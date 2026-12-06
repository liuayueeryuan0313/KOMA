import {constants, createCipheriv, createPublicKey, publicEncrypt, randomInt} from 'node:crypto';
import {request} from 'node:https';
import {sanitizeExams, sanitizePeriods, sanitizeSchedule} from './jw-core.mjs';
import {LabClient} from './lab-core.mjs';
import {casOrigin, casProxy, fail, jwProxy, labEntry, labProxy, openBrowser, pageRequest, vpnOrigin} from './sdut-vpn-browser.mjs';

const casPath = '/authserver/login';
const vpnCallback = '/passport/v1/auth/cas';
const labOriginal = 'https://syjxgl.sdut.edu.cn';
const labLoginPaths = new Set(['/zxcas', '/zxcas/']);
const labExchange = '/config/sys/cas/login';
const labTimetable = '/teach/teach/stuTime/listStuTimePage';
const jwLoginPath = '/jwglxt/xtgl/login_slogin.html';
const jwPublicKeyPath = '/jwglxt/xtgl/login_getPublicKey.html';
const labFields = ['course_name','exp_name','week','week_day','jc_start','jc_end','room_name','teacher_name','form','row_id'];

function captchaInputs(html) {
  return /<input\b[^>]*(?:id|name)=["'](?:otpCode|smsCode|mfaCode)["']/i.test(html);
}

function randomText(length) {
  const alphabet = 'ABCDEFGHJKMNPQRSTWXYZabcdefhijkmnprstwxyz2345678';
  return Array.from({length}, () => alphabet[randomInt(alphabet.length)]).join('');
}

function json(result, code) {
  if (result?.status === 200) {
    try { return JSON.parse(result.text); } catch {}
  }
  fail(code);
}

function campusSession(userAgent) {
  const cookies = new Map();
  return (url, body) => new Promise((resolve, reject) => {
    if (url.origin !== casOrigin) {
      reject(Object.assign(new Error('UNEXPECTED_AUTH_ORIGIN'), {code:'UNEXPECTED_AUTH_ORIGIN'}));
      return;
    }
    const headers = {
      'User-Agent':userAgent, Accept:'text/html,application/json,*/*',
      Cookie:[...cookies].map(([key, value]) => key + '=' + value).join('; '),
    };
    if (body) {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      headers['Content-Length'] = Buffer.byteLength(body);
      headers.Origin = casOrigin;
      headers.Referer = url.href;
    }
    const exchange = request(url, {method:body ? 'POST' : 'GET', headers, family:6, signal:AbortSignal.timeout(11000)}, response => {
      for (const cookie of response.headers['set-cookie'] ?? []) {
        const pair = cookie.split(';', 1)[0];
        const separator = pair.indexOf('=');
        if (separator > 0) cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
      }
      let text = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        if (text.length + chunk.length > 220000) response.destroy(new Error('CAS_RESPONSE_TOO_LARGE'));
        else text += chunk;
      });
      response.on('error', reject);
      response.on('end', () => resolve({status:response.statusCode, text, location:response.headers.location}));
    });
    exchange.on('error', reject);
    exchange.end(body);
  });
}

async function authenticateCas(exchange, loginUrl, credentials) {
  let response = await exchange(loginUrl);
  if (response.status === 200) {
    const form = response.text.match(/<form\b[^>]*id=["']pwdFromId["'][^>]*>([\s\S]*?)<\/form>/i)?.[1];
    if (!form || captchaInputs(form)) fail('AUTHENTICATION_FAILED');
    const inputs = [...form.matchAll(/<input\b[^>]*>/gi)].map(match => match[0]);
    const attr = (tag, name) => tag.match(new RegExp('\\b'+name+'=["\']([^"\']*)["\']', 'i'))?.[1] ?? '';
    const salt = attr(inputs.find(tag => attr(tag, 'id') === 'pwdEncryptSalt') ?? '', 'value').trim();
    if (Buffer.byteLength(salt) !== 16) fail('AUTHENTICATION_FAILED');

    const check = new URL('/authserver/checkNeedCaptcha.htl', casOrigin);
    check.search = new URLSearchParams({username:credentials.student_id, _:String(Date.now())});
    const challenge = json(await exchange(check), 'AUTHENTICATION_FAILED');
    if (challenge.isNeed !== false) fail('HUMAN_CAPTCHA_REQUIRED');

    const cipher = createCipheriv('aes-128-cbc', Buffer.from(salt), Buffer.from(randomText(16)));
    const password = Buffer.concat([cipher.update(randomText(64) + credentials.campus_password, 'utf8'), cipher.final()]);
    const data = new URLSearchParams();
    for (const tag of inputs) {
      if (attr(tag, 'type') === 'hidden' && attr(tag, 'name')) data.set(attr(tag, 'name'), attr(tag, 'value'));
    }
    data.set('username', credentials.student_id);
    data.set('password', password.toString('base64'));
    data.set('captcha', '');
    response = await exchange(loginUrl, data.toString());
  }
  if (response.status !== 302 || !response.location) fail('LOGIN_FAILED');
  const callback = new URL(response.location, casOrigin);
  if (!callback.searchParams.has('ticket')) fail('AUTHENTICATION_FAILED');
  return callback;
}

function observeSession(browser) {
  const state = {labIdentity:null, labKey:null, jwKeySettled:false};
  let identityRequest;
  const jwKeyRequests = new Set();
  browser.handleEvent = (method, params) => {
    let address;
    if (method === 'Fetch.requestPaused') address = params.request.url;
    else if (method === 'Network.requestWillBeSent') {
      address = params.request.url + (params.request.urlFragment ?? '');
      try {
        const reqUrl = new URL(params.request.url);
        if (reqUrl.origin === jwProxy && reqUrl.pathname === jwPublicKeyPath) jwKeyRequests.add(params.requestId);
      } catch {}
    } else if (method === 'Page.navigatedWithinDocument') address = params.url;
    else if (method === 'Page.frameNavigated') address = params.frame.url + (params.frame.urlFragment ?? '');
    else if (method === 'Network.responseReceived') {
      const url = new URL(params.response.url);
      if (url.origin === labProxy && url.pathname === labExchange && !identityRequest) identityRequest = params.requestId;
    } else if (method === 'Network.loadingFinished') {
      if (identityRequest === params.requestId) {
        void browser.responseBody(params.requestId).then(value => { state.labIdentity = value; }).catch(() => {});
      }
      if (jwKeyRequests.delete(params.requestId)) state.jwKeySettled = true;
    } else if (method === 'Network.loadingFailed') {
      if (jwKeyRequests.delete(params.requestId)) state.jwKeySettled = true;
    }
    if (!address) return;
    let url;
    try { url = new URL(address); } catch { return; }
    if (url.origin === labProxy && url.hash.startsWith('#/common/cas?')) {
      state.labKey ??= new URLSearchParams(url.hash.slice('#/common/cas?'.length)).get('id');
    }
    if (![casOrigin, casProxy].includes(url.origin) || url.pathname !== casPath) return;
    const serviceAddress = url.searchParams.get('service');
    let service;
    try { service = new URL(serviceAddress); } catch { return; }
    if (service.username || service.password) return;
    const secureLogin = new URL(casPath, casOrigin);
    secureLogin.searchParams.set('service', serviceAddress);
    if (service.origin === vpnOrigin && service.pathname === vpnCallback) state.vpnCas = secureLogin;
    if (service.origin === labOriginal && labLoginPaths.has(service.pathname)) state.labCas = secureLogin;
  };
  return state;
}

async function vpnResources(browser, state, exchange, credentials) {
  await browser.navigate(vpnOrigin + '/portal/');
  if (!await browser.waitFor(() => state.vpnCas, 9000)) {
    await browser.navigate(vpnOrigin + '/passport/v1/public/casLogin?sfDomain=cas.com');
  }
  const login = await browser.waitFor(() => state.vpnCas, 10000);
  if (!login) fail('VPN_PORTAL_UNAVAILABLE');
  const callback = await authenticateCas(exchange, login, credentials);
  if (callback.origin !== vpnOrigin || callback.pathname !== vpnCallback) fail('UNEXPECTED_AUTH_ORIGIN');
  await browser.navigate(callback);
  const listing = await browser.waitFor(async () => {
    const response = await browser.evaluate(async origin => {
      if (location.origin !== origin || !location.hash.startsWith('#/app_center')) return null;
      const response = await fetch('/controller/v1/user/appList', {signal:AbortSignal.timeout(6500)});
      if (!response.ok) return null;
      const result = await response.json();
      return result.code === 0 ? result.data : null;
    }, vpnOrigin);
    return response;
  }, 18000);
  if (!listing) fail('VPN_SESSION_UNAVAILABLE');
  return listing;
}

function resourceAddress(list, origin) {
  if (Array.isArray(list)) {
    for (const item of list) {
      const match = resourceAddress(item, origin);
      if (match) return match;
    }
  } else if (list && typeof list === 'object') {
    if (typeof list.accessAddress === 'string') {
      try {
        const url = new URL(list.accessAddress);
        if (url.origin === origin && !url.username && !url.password) return url;
      } catch {}
    }
    return resourceAddress(Object.values(list), origin);
  }
  return null;
}

async function fetchJwExams(post, profile, credentials, knownIdentity) {
  const examPath = profile.examPath || '/jwglxt/kwgl/kscx_cxXsksxxIndex.html';
  const examQuery = '?' + new URLSearchParams(profile.examQuery || {doType:'query', gnmkdm:'N358105'});
  const baseForm = profile.examForm || {xnm:profile.form.xnm, xqm:profile.form.xqm, ksmcdmb_id:'', kch:'', kc:'', ksrq:'', kkbm_id:''};
  const items = [];
  let identity = knownIdentity || null;
  let totalPages = 1;
  for (let page = 1; page <= totalPages; page++) {
    if (page > 20) fail('INVALID_PAGINATION');
    const params = new URLSearchParams({
      ...baseForm,
      _search:'false', nd:String(Date.now()),
      'queryModel.showCount':'100', 'queryModel.currentPage':String(page),
      'queryModel.sortName':'', 'queryModel.sortOrder':'asc', time:'0',
    });
    const raw = json(await post(examPath + examQuery, params), 'FETCH_FAILED');
    if (!Array.isArray(raw.items)) fail('FETCH_FAILED');
    for (const row of raw.items) {
      const rowId = String(row.xh ?? '');
      if (rowId && rowId !== credentials.student_id) fail('STUDENT_ID_MISMATCH');
      if (!identity && rowId === credentials.student_id) {
        identity = {studentId:rowId, name:String(row.xm ?? rowId)};
      }
    }
    const clean = sanitizeExams(raw);
    if (page === 1) totalPages = clean.totalPage;
    items.push(...clean.items);
    if (!raw.items.length) break;
  }
  return {items, identity};
}

async function teaching(browser, entry, state, credentials, config, mode) {
  const authOnly = mode === 'login';
  const wantTeaching = mode === 'teaching' || mode === 'bundle' || authOnly;
  const wantExam = mode === 'exam' || mode === 'bundle';
  const profile = config.jwProfile;
  state.jwKeySettled = false;
  await browser.navigate(entry);
  const fields = await browser.waitFor(() => browser.evaluate(({origin, path}) => {
    if (location.origin !== origin || location.pathname !== path || document.readyState !== 'complete') return null;
    const field = name => document.getElementById(name)?.value ?? '';
    if (!field('csrftoken')) return null;
    return {
      csrf:field('csrftoken'), language:field('language'), kind:field('ydType'), encrypted:field('mmsfjm'),
      limitEnabled:field('mmsrddcshkzfs'), limit:field('yzcskz'),
      captcha:Boolean(document.querySelector('#yzm,#dlyzm,[name=yzm],[name=dlyzm]')),
      sms:field('dxsyrz') === '1', agreement:field('userPolicyOn') === '1',
    };
  }, {origin:jwProxy, path:jwLoginPath}), 17000);
  if (!fields) fail('AUTHENTICATION_FAILED');
  if (fields.captcha || fields.agreement) fail('HUMAN_VERIFICATION_REQUIRED');
  if (fields.sms) fail('SMS_VERIFICATION_REQUIRED');
  if (fields.encrypted !== '1') fail('AUTHENTICATION_FAILED');
  // Wait for login.js's initial public-key XHR to finish so it cannot overwrite the session RSA keypair mid-login.
  await browser.waitFor(() => state.jwKeySettled, 4000);

  const ajaxHeaders = {
    Accept:'text/html,application/json;q=0.9,*/*;q=0.8',
    'X-Requested-With':'XMLHttpRequest',
  };
  const keyRequest = jwPublicKeyPath + '?time=' + Date.now();
  let key;
  try {
    key = json(await pageRequest(browser, jwProxy, keyRequest, {headers:ajaxHeaders}), 'AUTHENTICATION_FAILED');
  } catch {}
  if (!key?.modulus || !key?.exponent) {
    // Some gateway responses expose the key as a document instead of a JSON AJAX response.
    await browser.navigate(new URL(keyRequest, jwProxy));
    key = await browser.waitFor(() => browser.evaluate(({origin, path}) => {
      if (location.origin !== origin || location.pathname !== path) return null;
      try { return JSON.parse(document.body.innerText); } catch { return null; }
    }, {origin:jwProxy, path:jwPublicKeyPath}), 9000);
  }
  if (typeof key?.modulus !== 'string' || typeof key?.exponent !== 'string') fail('AUTHENTICATION_FAILED');

  const post = (path, fields, extraHeaders = ajaxHeaders) => pageRequest(browser, jwProxy, path, {
    method:'POST', body:fields.toString(),
    headers:{
      ...extraHeaders,
      'Content-Type':'application/x-www-form-urlencoded; charset=UTF-8',
    },
  });
  if (fields.limitEnabled === '1') {
    const recent = json(await post('/jwglxt/xtgl/login_cxDlxgxx.html', new URLSearchParams({yhm:credentials.student_id})), 'AUTHENTICATION_FAILED');
    if (String(recent) === '0') fail('LOGIN_FAILED');
    if (Number(String(recent).split('_')[0]) >= Number(fields.limit || 5)) fail('ACCOUNT_FAILURE_LIMIT_REQUIRES_HUMAN_REVIEW');
  }
  const rsa = createPublicKey({format:'jwk', key:{kty:'RSA',
    n:Buffer.from(key.modulus, 'base64').toString('base64url'),
    e:Buffer.from(key.exponent, 'base64').toString('base64url'),
  }});
  const password = publicEncrypt({key:rsa, padding:constants.RSA_PKCS1_PADDING}, Buffer.from(credentials.jw_password)).toString('base64');
  const form = new URLSearchParams({csrftoken:fields.csrf, language:fields.language || 'zh_CN', ydType:fields.kind || '', yhm:credentials.student_id});
  form.append('mm', password);
  form.append('mm', password);
  const login = await post(jwLoginPath + '?time=' + Date.now(), form, {
    Accept:'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  });
  if (!login || (login.status !== 200 && login.type !== 'opaqueredirect') ||
      (login.status === 200 && /id=["'](?:csrftoken|tips)["']/.test(login.text))) fail('LOGIN_FAILED');

  const fetchedAt = new Date().toISOString();
  const query = '?' + new URLSearchParams(profile.query);
  let identity = null;
  let teachingPayload = null;
  if (wantTeaching) {
    const raw = json(await post(profile.path + query, new URLSearchParams(profile.form)), 'FETCH_FAILED');
    const studentId = String(raw.xsxx?.XH ?? raw.xsxx?.xh ?? '');
    if (studentId !== credentials.student_id) fail('STUDENT_ID_MISMATCH');
    identity = {studentId, name:String(raw.xsxx?.XM ?? studentId)};
    const schedule = sanitizeSchedule(raw);
    if (!authOnly && !schedule.kbList.length) fail('EMPTY_TIMETABLE');
    const periods = authOnly ? [] : sanitizePeriods(json(
      await post(profile.periodsPath + query, new URLSearchParams(profile.periodsForm)), 'FETCH_FAILED'));
    teachingPayload = {
      schemaVersion:1, adapter:'jw-web', fetchedAt, identity,
      request:{xnm:profile.form.xnm, xqm:profile.form.xqm, gnmkdm:profile.query.gnmkdm},
      calendarTerm:config.term, maxWeekNumber:config.maxWeekNumber, ...schedule, periods,
    };
  }
  let examPayload = null;
  if (wantExam) {
    const result = await fetchJwExams(post, profile, credentials, identity);
    identity = result.identity;
    if (!identity) {
      // Confirm authenticated identity when no exams are published yet for this term.
      const check = json(await post(profile.path + query, new URLSearchParams(profile.form)), 'FETCH_FAILED');
      const studentId = String(check.xsxx?.XH ?? check.xsxx?.xh ?? '');
      if (studentId !== credentials.student_id) fail('STUDENT_ID_MISMATCH');
      identity = {studentId, name:String(check.xsxx?.XM ?? studentId)};
    }
    examPayload = {
      schemaVersion:1, adapter:'jw-exam', fetchedAt, identity,
      request:{xnm:profile.form.xnm, xqm:profile.form.xqm, gnmkdm:profile.examQuery?.gnmkdm || 'N358105'},
      calendarTerm:config.term, maxWeekNumber:config.maxWeekNumber, items:result.items,
    };
  }
  if (mode === 'bundle') return {schemaVersion:1, adapter:'jw-bundle', fetchedAt, identity, teaching:teachingPayload, exam:examPayload};
  if (mode === 'exam') return examPayload;
  return teachingPayload;
}

async function laboratory(browser, entry, state, exchange, credentials, config, authOnly) {
  await browser.navigate(entry);
  const officialEntry = await browser.waitFor(() => browser.evaluate(({origin, school}) => {
    if (location.origin !== origin) return false;
    return [...document.links].some(link => {
      const url = new URL(link.href);
      return url.origin === school && ['/zxcas', '/zxcas/'].includes(url.pathname);
    });
  }, {origin:labEntry, school:labOriginal}), 14000);
  if (!officialEntry) fail('AUTHENTICATION_FAILED');
  await browser.navigate(labEntry + '/zxcas');
  const login = await browser.waitFor(() => state.labCas, 11000);
  if (!login) fail('AUTHENTICATION_FAILED');
  const callback = await authenticateCas(exchange, login, credentials);
  if (callback.origin !== labOriginal || !labLoginPaths.has(callback.pathname)) fail('UNEXPECTED_AUTH_ORIGIN');
  // The resource proxy publishes this HTTPS backend under its DNS name. The IP alias strips the ticket on its redirect.
  await browser.navigate(new URL(callback.pathname + callback.search + callback.hash, labProxy));
  const opened = await browser.waitFor(() => browser.evaluate(origin =>
    location.origin === origin && document.readyState === 'complete' && !location.hash.startsWith('#/login'), labProxy), 15000);
  if (!opened) fail('LAB_CAS_EXCHANGE_FAILED');
  const authorization = await browser.waitFor(async () => state.labKey || browser.evaluate(origin => {
    if (location.origin !== origin || !location.hash.startsWith('#/common/cas?')) return null;
    return new URLSearchParams(location.hash.slice('#/common/cas?'.length)).get('id');
  }, labProxy), 16000);
  if (!authorization) fail('LAB_CAS_EXCHANGE_FAILED');

  const client = new LabClient(async (url, options) => {
    if (url.origin !== labProxy) fail('UNEXPECTED_AUTH_ORIGIN');
    const headers = {...options.headers};
    for (const name of ['Origin','Referer','Cookie']) delete headers[name];
    const result = await browser.evaluate(async request => {
      if (location.origin !== request.origin) return {status:0, type:'origin_changed'};
      try {
        const response = await fetch(request.path, {
          method:'POST', credentials:'same-origin', redirect:'manual', headers:request.headers,
          body:request.body, signal:AbortSignal.timeout(7500),
        });
        return {status:response.status, type:response.type, text:await response.text()};
      } catch (error) {
        return {status:0, type:error.name};
      }
    }, {origin:labProxy, path:url.pathname + url.search, headers, body:options.body});
    if (!result?.status) fail('LAB_FETCH_FAILED');
    return new Response(result.text, {status:result.status});
  }, {base:labProxy});
  client.authorization = authorization;
  let account = await browser.waitFor(() => state.labIdentity, 3200);
  account ??= await client.post(labExchange);
  if (account.code !== 200 || account.user_type !== 'Student') fail('LAB_CAS_EXCHANGE_FAILED');
  const studentId = String(account.user_no ?? '');
  if (studentId !== credentials.student_id) fail('STUDENT_ID_MISMATCH');
  const identity = {studentId, name:String(account.realName ?? account.userRealName ?? account.user_name ?? account.xm ?? account.name ?? studentId)};
  if (account.cts) client.offset = Number(account.cts) - Date.now();

  const pages = [];
  let totalPages = 1;
  let expected;
  for (let number = 1; !authOnly && number <= totalPages; number++) {
    if (number > 100) fail('INVALID_PAGINATION');
    const data = {yearterm:config.term, currpage:number, pagesize:15};
    const response = await client.post(labTimetable, {data, route:'/6001/modules/teach/stu/result/result'});
    const page = response.result;
    if (response.code !== 200 || !Array.isArray(page?.list)) fail('LAB_FETCH_FAILED');
    const count = Number(page.totalCount);
    const pageCount = Number(page.totalPage);
    if (!Number.isInteger(count) || count < 0 || Number(page.currPage) !== number || Number(page.pageSize) !== 15 ||
        pageCount !== Math.max(1, Math.ceil(count / 15)) || page.list.length !== Math.min(15, Math.max(0, count - (number - 1) * 15))) {
      fail('INVALID_PAGINATION');
    }
    if (number === 1) {
      expected = count;
      totalPages = pageCount;
    }
    if (count !== expected || pageCount !== totalPages) fail('PAGINATION_CHANGED_DURING_FETCH');
    pages.push({request:data, result:{totalCount:page.totalCount, totalPage:page.totalPage, currPage:page.currPage, pageSize:page.pageSize,
      list:page.list.map(row => Object.fromEntries(labFields.filter(key => key in row).map(key => [key, row[key]]))),
    }});
  }
  if (!authOnly && !expected) fail('EMPTY_OR_INCOMPLETE_LAB_TIMETABLE');
  return {schemaVersion:1, adapter:'lab-har', calendarTerm:config.term, capturedAt:new Date().toISOString(),
    pages, sourceMode:'live_cas_signed_http', identity, identityFields:Object.keys(account)};
}

export async function fetchSdutVpn(executable, operation, credentials, config) {
  const authOnly = operation.endsWith('_login');
  const isTeaching = operation.startsWith('jw_');
  const jwMode = operation === 'jw_exam_fetch' ? 'exam' : operation === 'jw_bundle_fetch' ? 'bundle' : authOnly ? 'login' : 'teaching';
  if (!credentials.student_id || !credentials.campus_password || (isTeaching && !credentials.jw_password)) fail('CREDENTIALS_MISSING');
  if (!/^\d{4}-\d{4}-[12]$/.test(config.term)) fail('INVALID_TERM_PROFILE');

  const browser = await openBrowser(executable);
  try {
    const state = observeSession(browser);
    const exchange = campusSession(browser.userAgent);
    const list = await vpnResources(browser, state, exchange, credentials);
    const entry = resourceAddress(list, isTeaching ? jwProxy : labEntry);
    if (!entry) fail('VPN_RESOURCE_UNAVAILABLE');
    return isTeaching ? await teaching(browser, entry, state, credentials, config, jwMode)
      : await laboratory(browser, entry, state, exchange, credentials, config, authOnly);
  } finally {
    await browser.close();
  }
}
