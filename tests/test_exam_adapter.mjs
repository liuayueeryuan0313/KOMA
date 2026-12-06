import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sanitizeExams, validateProfile} from '../adapters/scripts/jw-core.mjs';
import {jwProfile, schoolProfile} from '../adapters/scripts/school-profile.mjs';

test('sanitizeExams keeps schedule fields, strips personal PII, and rejects non-JSON/missing items', () => {
  const clean = sanitizeExams({
    totalCount: 1,
    totalPage: 1,
    items: [{
      xh: '25110000000',
      xh_id: '25110000000',
      xm: '测试学生',
      bj: '演示班',
      xb: '男',
      kch: 'DEMO001',
      kcmc: '材料设计示例',
      kssj: '2027-01-15(09:25-11:10)',
      cdmc: '演示楼 A102',
      zwh: '17',
      cdxqmc: '示例校区',
      ksmc: '示例期末考试',
      ksfs: '笔试',
      khfs: '考试',
      cxbj: '否',
      jxbmc: '材料设计示例-0005',
      xnm: '2026',
      xqm: '3',
      sjbh: '统一-26-27-1-DEMO001',
    }],
  });
  assert.equal(clean.totalCount, 1);
  assert.equal(clean.totalPage, 1);
  assert.equal(clean.items.length, 1);
  const row = clean.items[0];
  assert.equal(row.kcmc, '材料设计示例');
  assert.equal(row.kssj, '2027-01-15(09:25-11:10)');
  assert.equal(row.cdmc, '演示楼 A102');
  assert.equal(row.zwh, '17');
  assert.equal('xh' in row, false);
  assert.equal('xm' in row, false);
  assert.equal('bj' in row, false);
  assert.throws(() => sanitizeExams(null));
  assert.throws(() => sanitizeExams({items: 'not-array'}));
});

test('jwProfile populates and validates examPath for default and custom schools', () => {
  const base = JSON.parse(readFileSync(new URL('../adapters/jw-request.json', import.meta.url), 'utf8'));
  const sdut = jwProfile(base, schoolProfile());
  validateProfile(sdut);
  assert.equal(sdut.examPath, '/jwglxt/kwgl/kscx_cxXsksxxIndex.html');
  assert.equal(sdut.examQuery.gnmkdm, 'N358105');

  const custom = jwProfile(base, schoolProfile({
    school_profile: 'custom',
    school_custom: {name: '测试学校', jw_base: 'https://jw.example.edu.cn/newjw', jw_campus_id: '2'},
  }));
  validateProfile(custom);
  assert.equal(custom.examPath, '/newjw/kwgl/kscx_cxXsksxxIndex.html');

  const broken = {...custom, examPath: '/newjw/other/path.html'};
  assert.throws(() => validateProfile(broken), /SCHOOL_CONFIG_INVALID/);
});

test('frontend exam editor, shared JW notice, and subscription card render cleanly', async () => {
  const nodes = new Map();
  const handlers = {};
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {innerHTML: '', showModal() { this.open = true; }, close() { this.open = false; }});
    return nodes.get(selector);
  };
  const context = vm.createContext({
    document: {querySelector: node, querySelectorAll: () => [], addEventListener: (e, h) => { handlers[e] = h; }},
    Intl, Date, setInterval() {}, setTimeout() {}, clearTimeout() {},
  });
  const source = readFileSync(new URL('../web/app.js', import.meta.url), 'utf8').replace(/^boot\(\);\s*$/m, '');
  vm.runInContext(source, context);
  vm.runInContext(`
    data = {
      user: {id: 'u1', username: 'alice', student_name: '测试同学', role: 'user'},
      settings: {
        mode: 'jw', has_jw_password: true, has_app_token: false, app_token_invalid: false,
        config: {term: '2026-2027-1', week1_monday: '2026-08-31', maxWeekNumber: 20, periods: {'1':['08:00','08:45'],'2':['08:55','09:40']}}
      },
      states: {
        teaching: {enabled: true, interval_minutes: 60, state: 'ok', warning: ''},
        lab: {enabled: true, interval_minutes: 1440, state: 'ok', warning: ''},
        exam: {enabled: true, interval_minutes: 60, state: 'ok', warning: ''}
      },
      calendars: {
        combined: {occurrences: 2, updated_at: '2026-12-06T09:00:00Z'},
        teaching: {occurrences: 1, updated_at: '2026-12-06T09:00:00Z'},
        lab: {occurrences: 0, updated_at: '2026-12-06T09:00:00Z'},
        exam: {occurrences: 1, updated_at: '2026-12-06T09:00:00Z'}
      },
      links: {combined: '/cal/a/combined.ics', teaching: '/cal/b/teaching.ics', lab: '/cal/c/lab.ics', exam: '/cal/d/exam.ics'},
      occurrences: [{
        kind: 'exam', occurrenceId: 'ex1', name: '[考试] 材料设计示例', week: 20, weekday: 5,
        date: '2027-01-15', startTime: '09:25', endTime: '11:10',
        startLocal: '2027-01-15T09:25:00', endLocal: '2027-01-15T11:10:00',
        location: '演示楼 A102 · 座位17', examRoom: '演示楼 A102', seatNumber: '17',
        examName: '示例期末考试', campus: '示例校区', examMode: '笔试'
      }]
    };
  `, context);

  const jwNotice = vm.runInContext('sharedJwSyncNotice()', context);
  assert.match(jwNotice, /教务教学与考试合并同步/);

  const subsHtml = vm.runInContext('icsSubscriptions()', context);
  assert.match(subsHtml, /EXAMINATION/);
  assert.match(subsHtml, /考试课表/);
  assert.match(subsHtml, /\/cal\/d\/exam\.ics/);

  vm.runInContext('lessonEditor(data.occurrences[0])', context);
  const modalHtml = node('#modal-content').innerHTML;
  assert.match(modalHtml, /编辑考试安排/);
  assert.match(modalHtml, /value="2027-01-15"/);
  assert.match(modalHtml, /value="09:25"/);
  assert.match(modalHtml, /value="17"/);

  await handlers.change({target: {form: {id: 'lesson-form'}, name: 'kind', value: 'exam'}});
  assert.equal(node('#lesson-exam-fields').hidden, false);
  assert.equal(node('#lesson-exam-fields').disabled, false);
  assert.equal(node('#lesson-period-fields').hidden, true);
  assert.equal(node('#lesson-period-fields').disabled, true);
});
