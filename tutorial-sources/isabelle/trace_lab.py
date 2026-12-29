"""Build the optional lid trace exercise in isolation, then package exactly the checked inputs."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from subprocess import check_output, run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import argparse
import json
import os
import shutil

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PUBLIC = ROOT / 'docs/tutorials/isabelle'
LAB = HERE / 'trace-lab'
ZIP = PUBLIC / 'lid-traces.zip'
VERSION = 'Isabelle2026'


def sources():
    return {
        'ROOT': (LAB / 'ROOT').read_bytes(),
        'Isabelle_Tutorial.thy': (PUBLIC / 'examples/Isabelle_Tutorial.thy').read_bytes(),
        'Lid_Traces.thy': (LAB / 'Lid_Traces.thy').read_bytes(),
        'README.txt': (LAB / 'README.txt').read_bytes(),
        'LICENSE': (ROOT / 'LICENSE').read_bytes(),
    }


def record(files):
    return {
        'session': 'Lid_Trace_Lab',
        'isabelle_version': VERSION,
        'command': 'isabelle build -D .',
        'exit_code': 0,
        'source_sha256': {f: sha256(data).hexdigest() for f, data in files.items()
                          if f == 'ROOT' or f.endswith('.thy')},
    }


def verify():
    files = sources()
    with ZipFile(ZIP) as archive:
        assert sorted(archive.namelist()) == sorted([*files, 'proof-status.json'])
        for name, data in files.items():
            assert archive.read(name) == data, name
        assert json.loads(archive.read('proof-status.json')) == record(files)
        assert archive.testzip() is None


def build(tool):
    executable = shutil.which(os.path.expanduser(tool))
    if not executable:
        raise SystemExit('Pass --isabelle /path/to/bin/isabelle or set ISABELLE_TOOL')
    tool = str(Path(executable).resolve())
    files = sources()
    with TemporaryDirectory() as tmp:
        work = Path(tmp) / 'traces'
        work.mkdir()
        for name, data in files.items():
            (work / name).write_bytes(data)
        env = dict(os.environ, HOME=tmp)
        if check_output([tool, 'version'], env=env, text=True).strip() != VERSION:
            raise SystemExit('This exercise has been tested with ' + VERSION)
        run([tool, 'build', '-D', '.'], check=True, cwd=work, env=env)

    if files != sources():
        raise SystemExit('The example changed during the build. Run again.')
    files['proof-status.json'] = (json.dumps(record(files), indent=2) + '\n').encode()
    data = BytesIO()
    with ZipFile(data, 'w') as archive:
        for name, payload in files.items():
            entry = ZipInfo(name)
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, payload, compress_type=ZIP_DEFLATED)
    ZIP.write_bytes(data.getvalue())
    verify()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--isabelle', default=os.environ.get('ISABELLE_TOOL') or 'isabelle')
    build(parser.parse_args().isabelle)
