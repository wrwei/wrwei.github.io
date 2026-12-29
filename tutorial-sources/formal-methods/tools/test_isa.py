"""Regression checks for the tutorial verifier. No prover or user heaps required."""
from contextlib import ExitStack, redirect_stdout
from importlib.util import module_from_spec, spec_from_file_location
from io import StringIO
from pathlib import Path
import os
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from zipfile import ZipFile

spec = spec_from_file_location('isa', Path(__file__).with_name('isa.py'))
isa = module_from_spec(spec)
spec.loader.exec_module(isa)


def result(text, code=0):
    return subprocess.CompletedProcess(['isabelle'], code, text)


class TestReplay(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.out = self.base / 'out'
        self.out.mkdir()
        stack = ExitStack()
        self.addCleanup(stack.close)
        stack.enter_context(patch.object(isa, 'OUT', str(self.out)))
        stack.enter_context(patch.object(isa, 'SRC', str(self.base)))
        stack.enter_context(patch.dict(os.environ, HOME=str(self.base)))
        self.page = self.base / 'module_01.md'
        self.page.write_text('```isabelle\nvalue "True"\n```\n```output\nold\n```\n')

    def test_require_requested_release(self):
        with patch.object(isa, 'run', return_value=result('Isabelle2025-2\n')):
            with self.assertRaisesRegex(SystemExit, isa.VERSION):
                isa.resolve_isabelle(sys.executable)

    def test_expected_failures_do_not_excuse_other_failures(self):
        names = ['Module_01', 'Module_01_Probe_1']
        isa.check_build(result('Unfinished session(s): Module_01_Probe_1\n', 1), names)
        for reason in ['Out of memory', 'Unfinished session(s): Module_01_Probe_1, Module_01',
                       'Unfinished session(s): Module_04_Probe_1']:
            with self.assertRaisesRegex(SystemExit, 'build failed'):
                isa.check_build(result(reason, 1), names)

    def test_require_separate_solution_log(self):
        names = {'M': ['M', 'M_Solutions']}
        log = 'Theory "M.M" (in M):\n'
        self.assertEqual({'M'}, isa.missing_sessions(log, names, names))
        log += 'Theory "M.M_Solutions" (in M):\n'
        self.assertEqual(set(), isa.missing_sessions(log, names, names))

    def replay(self, log, *, update=False):
        def prover(cmd):
            return result(log if cmd[1] == 'build_log' else '')

        args = ['isa.py'] + (['--update'] if update else [])
        with patch.object(sys, 'argv', args), patch.object(isa, 'run', prover), \
                patch.object(isa, 'load_symbols', return_value={}), \
                patch.object(isa, 'resolve_isabelle', return_value='isabelle'), \
                redirect_stdout(StringIO()), self.assertRaises(SystemExit) as ex:
            isa.main()
        return ex.exception.code

    def test_no_publishing_missing_or_incorrect_output(self):
        before = self.page.read_bytes()
        for log, update in [('', True), ('Theory "Module_01.Module_01" (in Module_01):\n', True),
                            ('Theory "Module_01.Module_01" (in Module_01):\n'
                             'Output (line 5 of "Module_01.thy"):\nnew\n', False)]:
            self.assertTrue(self.replay(log, update=update))
            self.assertEqual(before, self.page.read_bytes())
            self.assertFalse((self.out / 'formal-methods-theories.zip').exists())

    def test_update_only_includes_verified_files(self):
        theories = self.out / 'theories'
        theories.mkdir()
        (theories / 'old.thy').touch()
        (theories / 'notes.txt').touch()
        log = 'Theory "Module_01.Module_01" (in Module_01):\nOutput (line 5 of "Module_01.thy"):\nnew\n'
        self.assertEqual(0, self.replay(log, update=True))
        self.assertIn('\nnew\n', self.page.read_text())
        with ZipFile(self.out / 'formal-methods-theories.zip') as archive:
            self.assertEqual({Path(x).name for x in archive.namelist()},
                             {'LICENSE', 'ROOT', 'Module_01.thy', 'README.txt'})
            self.assertNotIn(b'old', archive.read('formal-methods-theories/ROOT'))


if __name__ == '__main__':
    unittest.main()
