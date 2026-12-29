"""Package and exercise the actual Skylog download separately from the seven lesson scripts."""
from io import BytesIO
import os
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

COURSE = Path(__file__).resolve().parent
ROOT = COURSE.parents[1]
PROJECT = COURSE / 'project'
DOWNLOAD = ROOT / 'docs/tutorials/practical-python/skylog.zip'


def package():
    data = BytesIO()
    with ZipFile(data, 'w') as archive:
        paths = [PROJECT / 'README.md', ROOT / 'LICENSE']
        paths.extend(sorted((PROJECT / 'skylog').glob('*.py')))
        paths.extend(sorted((PROJECT / 'tests').glob('test_*.py')))
        paths.extend(sorted((PROJECT / 'examples').glob('*.csv')))
        paths.append(PROJECT / 'examples/expected.json')
        for path in paths:
            name = 'LICENSE' if path.name == 'LICENSE' else path.relative_to(PROJECT).as_posix()
            entry = ZipInfo('skylog-project/' + name)
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
    return data.getvalue()


def exercise(data):
    with TemporaryDirectory() as work:
        with ZipFile(BytesIO(data)) as archive:
            archive.extractall(work)
        root = Path(work) / 'skylog-project'
        env = dict(os.environ, PYTHONDONTWRITEBYTECODE='1', PYTHONNOUSERSITE='1')
        env.pop('PYTHONPATH', None)
        python = [sys.executable, '-B']
        subprocess.run(python + ['-m', 'unittest', 'discover', '-s', 'tests'],
                       cwd=root, env=env, check=True, timeout=90)

        def cli(*args):
            return subprocess.run(python + ['-m', 'skylog', *args], cwd=root, env=env,
                                  capture_output=True, timeout=10)

        expected = (root / 'examples/expected.json').read_bytes()
        screen = cli('examples/night.csv')
        assert (screen.returncode, screen.stdout, screen.stderr) == (0, expected, b'')
        options = ['--output', 'trial.json']
        first = cli('examples/night.csv', *options)
        assert (first.returncode, first.stdout, first.stderr) == (0, b'', b'')
        assert (root / 'trial.json').read_bytes() == expected
        second = cli('examples/bad.csv', *options)
        assert (second.returncode, second.stdout) == (2, b'')
        assert second.stderr.decode().strip() == 'skylog: line 4: minutes must use digits 0 to 9'
        assert (root / 'trial.json').read_bytes() == expected


if __name__ == '__main__':
    data = package()
    exercise(data)
    if sys.argv[1:] == ['--build']:
        DOWNLOAD.parent.mkdir(parents=True, exist_ok=True)
        DOWNLOAD.write_bytes(data)
    elif sys.argv[1:]:
        raise SystemExit('Use project.py [--build]')
    with ZipFile(DOWNLOAD) as actual, ZipFile(BytesIO(data)) as expected:
        assert sorted(actual.namelist()) == sorted(expected.namelist())
        for name in expected.namelist():
            assert actual.read(name) == expected.read(name), name
    print('Skylog package, examples and command tests passed.')
