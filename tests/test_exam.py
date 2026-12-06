import copy
import json
import sqlite3
import tempfile
import threading
import unittest
from contextlib import closing
from datetime import date
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from adapters.scripts.compile_calendar import compile_calendar, normalize
from adapters.scripts.import_jw import convert_exams, parse_exam_time
from koma.calendar_edit import delete_occurrence, save_occurrence
from koma.calendar_layers import resolve_occurrence
from koma.core import Store
from koma.server import CalendarServer
from koma.sync import SourceError, SyncManager
from koma.widget_api import WidgetAPI
from test_service import PASSWORD, jw_payload, lab_payload, teaching

# Synthetic exam records exercise field layout without publishing any student's schedule.
EXAM_ITEMS = [
    {
        'xnm': '2026', 'xqm': '3', 'kch': 'DEMO001', 'kcmc': '材料设计示例',
        'kssj': '2027-01-15(09:25-11:10)', 'cdmc': '演示楼 A102', 'zwh': '17',
        'cdxqmc': '示例校区', 'ksmc': '示例期末考试',
        'ksfs': '笔试', 'khfs': '考试', 'cxbj': '否', 'jxbmc': '材料设计示例-0005',
        'sjbh': '统一-示例期末考试-材料设计示例-DEMO001',
    },
    {
        'xnm': '2026', 'xqm': '3', 'kch': 'DEMO002', 'kcmc': '应用科学示例',
        'kssj': '2026-08-28（13：30～15：15）', 'cdmc': '演示楼 B203', 'zwh': '28',
        'cdxqmc': '示例校区', 'ksmc': '示例补考',
        'jxbmc': '示例补考应用科学示例',
        'sjbh': '二次-26-27-1-DEMO002',
    },
    {
        'xnm': '2026', 'xqm': '3', 'kch': '999999999', 'kcmc': '时间待定课程',
        'kssj': '待定', 'cdmc': '', 'zwh': '', 'ksmc': '期末考查',
    },
]


def exam_payload(config, items=None):
    return {
        'schemaVersion': 1,
        'adapter': 'jw-exam',
        'fetchedAt': '2026-12-06T09:00:00Z',
        'identity': {'name': '测试学生', 'studentId': '25110000000'},
        'request': {'xnm': '2026', 'xqm': '3', 'gnmkdm': 'N358105'},
        'calendarTerm': config['term'],
        'maxWeekNumber': config['maxWeekNumber'],
        'items': EXAM_ITEMS if items is None else items,
    }


class ExamFakeBridge:
    def __init__(self, items=None):
        self.calls = []
        self.items = EXAM_ITEMS if items is None else items
        self.jw_error = None

    def call(self, operation, creds, config):
        self.calls.append(operation)
        if operation == 'app_fetch':
            return {'snapshot': teaching(config), 'identity': {'name': '测试学生', 'studentId': '25110000000'}}
        if operation == 'lab_fetch':
            return {'payload': lab_payload(config)}
        if operation == 'jw_fetch':
            if self.jw_error:
                raise SourceError(self.jw_error)
            return {'payload': jw_payload(config)}
        if operation == 'jw_exam_fetch':
            if self.jw_error:
                raise SourceError(self.jw_error)
            return {'payload': exam_payload(config, self.items)}
        if operation == 'jw_bundle_fetch':
            if self.jw_error:
                raise SourceError(self.jw_error)
            tp = jw_payload(config)
            ep = exam_payload(config, self.items)
            return {'payload': {'schemaVersion': 1, 'adapter': 'jw-bundle', 'identity': tp['identity'], 'teaching': tp, 'exam': ep}}
        raise AssertionError(operation)


class ExamTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.store = Store(self.temp.name)
        self.uid = self.store.create_user('exam-user', PASSWORD)['id']
        self.store.update_settings(self.uid, {
            'student_id': '25110000000',
            'campus_password': 'Campus-password-42',
            'jw_password': 'Jw-password-42',
            'mode': 'jw',
        })
        self.bridge = ExamFakeBridge()
        self.manager = SyncManager(self.store, self.bridge)

    def tearDown(self):
        self.manager.close()
        self.temp.cleanup()

    def test_parse_convert_normalize_and_compile_exam_ics(self):
        self.assertEqual(parse_exam_time('2027-01-15(09:25-11:10)'), (date(2027, 1, 15), '09:25', '11:10'))
        self.assertEqual(parse_exam_time('2026-08-28（13：30～15：15）'), (date(2026, 8, 28), '13:30', '15:15'))
        self.assertIsNone(parse_exam_time('待定'))
        self.assertIsNone(parse_exam_time(''))

        config = self.store.settings(self.uid)['config']
        profile = self.manager._jw_profile(self.store.settings(self.uid))
        snapshot = convert_exams(exam_payload(config), config, profile)
        self.assertEqual(len(snapshot['rows']), 2)
        self.assertEqual(len(snapshot['unscheduled']), 1)

        normalized = normalize(snapshot, config)
        self.assertEqual(len(normalized['occurrences']), 2)
        # Pre-week-1 retake exam (2026-08-28 before 2026-08-31) must succeed without throwing!
        retake = next(r for r in normalized['occurrences'] if r['date'] == '2026-08-28')
        self.assertEqual(retake['week'], 0)
        final = next(r for r in normalized['occurrences'] if r['date'] == '2027-01-15')
        self.assertEqual(final['name'], '[考试] 材料设计示例')
        self.assertEqual(final['location'], '演示楼 A102 · 座位17')
        self.assertEqual(final['startLocal'], '2027-01-15T09:25:00')
        self.assertEqual(final['endLocal'], '2027-01-15T11:10:00')

        ics, metrics = compile_calendar(normalized, config)
        unfolded = ics.replace('\r\n ', '')
        self.assertEqual(metrics['occurrences'], 2)
        self.assertEqual(metrics['weeklySeries'], 0)
        self.assertIn('SUMMARY:[考试] 材料设计示例', unfolded)
        self.assertIn('LOCATION:演示楼 A102 · 座位17', unfolded)
        self.assertIn('DTSTART;TZID=Asia/Shanghai:20270115T092500', unfolded)
        self.assertIn('DTEND;TZID=Asia/Shanghai:20270115T111000', unfolded)
        self.assertIn('考试批次：示例期末考试', unfolded)
        self.assertIn('座位号：17', unfolded)
        self.assertIn('考试方式：笔试 / 考试', unfolded)
        self.assertIn('TRIGGER;RELATED=START:-PT20M', unfolded)

    def test_bundled_jw_sync_reuses_single_login_and_updates_combined(self):
        self.manager.submit(self.uid, ['teaching', 'exam']).result(timeout=5)
        self.assertEqual(self.bridge.calls, ['jw_bundle_fetch'])
        dash = self.store.dashboard(self.uid, 'http://localhost')
        self.assertEqual(dash['states']['teaching']['state'], 'ok')
        self.assertEqual(dash['states']['exam']['state'], 'ok')
        self.assertEqual(dash['calendars']['exam']['occurrences'], 2)
        self.assertEqual(dash['calendars']['combined']['occurrences'], 5)
        self.assertIn('SUMMARY:[考试] 材料设计示例', self.store.calendar(self.uid, 'combined')['ics'].replace('\r\n ', ''))
        self.assertIn('exam', dash['links'])

    def test_shared_jw_interval_groups_teaching_and_exam_in_one_login(self):
        self.store.update_settings(self.uid, {
            'teaching': {'enabled': True, 'interval_minutes': 60},
            'exam': {'enabled': True, 'interval_minutes': 60},
        })
        self.manager.submit(self.uid, ['exam']).result(timeout=5)
        self.assertEqual(self.bridge.calls, ['jw_bundle_fetch'])
        states = self.store.dashboard(self.uid, 'http://localhost')['states']
        self.assertEqual(states['teaching']['next_run'], states['exam']['next_run'])
        self.assertEqual(states['teaching']['state'], 'ok')
        self.assertEqual(states['exam']['state'], 'ok')

    def test_failed_bundled_jw_login_does_not_retry_exam_in_same_job(self):
        self.bridge.jw_error = 'LOGIN_FAILED'
        self.manager.submit(self.uid, ['teaching', 'exam']).result(timeout=5)
        self.assertEqual(self.bridge.calls, ['jw_bundle_fetch'])
        states = self.store.dashboard(self.uid, 'http://localhost')['states']
        self.assertEqual(states['teaching']['state'], 'error')
        self.assertEqual(states['exam']['state'], 'error')

    def test_zero_exams_publishes_valid_empty_exam_calendar(self):
        self.bridge.items = []
        self.manager.submit(self.uid, ['exam']).result(timeout=5)
        self.assertEqual(self.bridge.calls, ['jw_exam_fetch'])
        dash = self.store.dashboard(self.uid, 'http://localhost')
        self.assertEqual(dash['states']['exam']['state'], 'ok')
        self.assertEqual(dash['calendars']['exam']['occurrences'], 0)
        cal = self.store.calendar(self.uid, 'exam')
        self.assertIsNotNone(cal)
        self.assertIn('BEGIN:VCALENDAR', cal['ics'])
        self.assertNotIn('BEGIN:VEVENT', cal['ics'])

    def test_legacy_database_migrates_sync_state_check_and_creates_exam_link(self):
        legacy_dir = tempfile.TemporaryDirectory()
        try:
            # First bootstrap normally, then downgrade sync_state schema + remove exam rows to simulate pre-exam DB.
            initial = Store(legacy_dir.name)
            uid = initial.create_user('legacy-u', PASSWORD)['id']
            old_teaching_link = initial.links(uid, 'http://localhost')['teaching']
            with closing(sqlite3.connect(initial.path)) as conn:
                conn.executescript('''
                    PRAGMA foreign_keys=OFF;
                    CREATE TABLE sync_state_old(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('teaching','lab')),enabled INTEGER NOT NULL DEFAULT 0,interval_minutes INTEGER NOT NULL DEFAULT 360,next_run TEXT,last_attempt TEXT,last_success TEXT,state TEXT NOT NULL DEFAULT 'idle',active_source TEXT,warning TEXT NOT NULL DEFAULT '',identity_name TEXT NOT NULL DEFAULT '',identity_id TEXT NOT NULL DEFAULT '',PRIMARY KEY(user_id,kind));
                    INSERT INTO sync_state_old SELECT * FROM sync_state WHERE kind IN ('teaching','lab');
                    DROP TABLE sync_state;
                    ALTER TABLE sync_state_old RENAME TO sync_state;
                    DELETE FROM links WHERE kind='exam';
                    PRAGMA foreign_keys=ON;
                ''')
            migrated = Store(legacy_dir.name)
            dash = migrated.dashboard(uid, 'http://localhost')
            self.assertIn('exam', dash['states'])
            self.assertIn('exam', dash['links'])
            self.assertEqual(dash['links']['teaching'], old_teaching_link)
        finally:
            legacy_dir.cleanup()

    def test_manual_exam_crud_and_reschedule_conflict_resolution(self):
        self.manager.submit(self.uid, ['exam']).result(timeout=5)
        rows = [r for r in self.store.dashboard(self.uid, '')['occurrences'] if r['kind'] == 'exam']
        target = next(r for r in rows if r['date'] == '2027-01-15')

        # Edit seat number manually, then school changes room -> conflict detected and resolvable!
        edited = save_occurrence(self.store, self.uid, 'exam', {
            'name': target['name'], 'date': target['date'], 'startTime': '09:25', 'endTime': '11:10',
            'examRoom': '演示楼 A102', 'seatNumber': '99', 'examName': target['examName'],
            'campus': '示例校区', 'examMode': '笔试', 'revision': target['revision'],
        }, target['occurrenceId'])
        self.assertEqual(edited['location'], '演示楼 A102 · 座位99')

        updated_items = copy.deepcopy(EXAM_ITEMS)
        updated_items[0]['zwh'] = '12'
        self.bridge.items = updated_items
        self.manager.submit(self.uid, ['exam']).result(timeout=5)
        after = next(r for r in self.store.dashboard(self.uid, '')['occurrences'] if r['occurrenceId'] == target['occurrenceId'])
        self.assertIn('seatNumber', after['conflictFields'])
        resolve_occurrence(self.store, self.uid, 'exam', target['occurrenceId'], 'restore', after['revision'])
        restored = next(r for r in self.store.dashboard(self.uid, '')['occurrences'] if r['occurrenceId'] == target['occurrenceId'])
        self.assertEqual(restored['seatNumber'], '12')
        self.assertEqual(restored['origin'], 'school')

        # Create manual exam & delete it
        manual = save_occurrence(self.store, self.uid, 'exam', {
            'name': '[考试] 随堂测验', 'date': '2026-12-20', 'startTime': '09:00', 'endTime': '10:30',
            'examRoom': '教1101', 'seatNumber': '8', 'examName': '随堂测验',
        })
        self.assertEqual(manual['location'], '教1101 · 座位8')
        delete_occurrence(self.store, self.uid, 'exam', manual['occurrenceId'], manual['revision'])
        self.assertNotIn(manual['occurrenceId'], {r['occurrenceId'] for r in self.store.dashboard(self.uid, '')['occurrences']})

    def test_http_exam_ics_and_widget_api(self):
        self.manager.submit(self.uid, ['teaching', 'lab', 'exam']).result(timeout=5)
        widget = WidgetAPI(self.store)
        payload = widget.timetable(self.uid, 'days=1', today=date(2027, 1, 15))
        self.assertEqual(payload['state'], 'ok')
        self.assertTrue(payload['sources']['exam']['available'])
        courses = payload['days'][0]['courses']
        self.assertEqual(len(courses), 1)
        self.assertEqual(courses[0]['kind'], 'exam')
        self.assertEqual(courses[0]['name'], '[考试] 材料设计示例')
        self.assertEqual(courses[0]['location'], '演示楼 A102 · 座位17')
        self.assertEqual(courses[0]['startAt'], '2027-01-15T09:25:00+08:00')

        server = CalendarServer(('127.0.0.1', 0), self.store, self.manager)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f'http://127.0.0.1:{server.server_port}'
        try:
            exam_url = self.store.links(self.uid, base)['exam']
            with urlopen(exam_url, timeout=5) as resp:
                ics_text = resp.read().decode('utf-8')
                etag = resp.headers['ETag']
            self.assertIn('SUMMARY:[考试] 材料设计示例', ics_text.replace('\r\n ', ''))
            with self.assertRaises(HTTPError) as not_mod:
                urlopen(Request(exam_url, headers={'If-None-Match': etag}), timeout=5)
            self.assertEqual(not_mod.exception.code, 304)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=3)


if __name__ == '__main__':
    unittest.main()
