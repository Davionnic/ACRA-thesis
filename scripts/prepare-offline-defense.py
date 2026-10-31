"""Prepare the same website UI and deployed backend for this Windows laptop."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import shutil
import subprocess


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--model', type=Path, required=True)
    parser.add_argument('--backend-source', type=Path, required=True)
    parser.add_argument('--backend-revision', required=True)
    parser.add_argument('--python', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    out = args.output.resolve()
    assert digest(args.model) == 'c490ef3fa87ce41d77aa36e17ae2ad7e0a4e47f3c5420cb4add22f42a4b1ae59'
    assert args.python.is_file() and (args.backend_source/'main.py').is_file()
    out.mkdir(parents=True, exist_ok=True)
    if (out/'manifest.json').exists():
        raise SystemExit('Backup already prepared. Use a new output directory to preserve its data.')
    env = os.environ.copy()
    env.update(VITE_API_URL='/', VITE_SUPABASE_URL='', VITE_SUPABASE_ANON_KEY='', VITE_OFFLINE_DEMO='true')
    npm = shutil.which('npm.cmd') or shutil.which('npm')
    subprocess.run([npm, 'run', 'build'], cwd=root, env=env, check=True)
    shutil.copytree(root/'dist', out/'frontend', dirs_exist_ok=True)
    for source in args.backend_source.rglob('*.py'):
        relative = source.relative_to(args.backend_source)
        if any(part in {'.venv','tests','__pycache__'} for part in relative.parts):
            continue
        target = out/'backend'/relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    shutil.copy2(args.model, out/'acra_v124_1280.onnx')
    shutil.copy2(root/'scripts/offline_server.py', out/'offline_server.py')
    # The local-only session uses the existing developer auth branch. It is not
    # an account, password, cloud token or authentication-effectiveness claim.
    (out/'frontend/offline-session.js').write_text(
        "localStorage.setItem('acra_mock_session', JSON.stringify({access_token:'mock-token-offline-local',user:{id:'local-dev-user',email:'offline@acra.local'}}));\n",
        encoding='utf-8')
    index = out/'frontend/index.html'
    index.write_text(index.read_text(encoding='utf-8').replace('<head>', '<head>\n<script src="/offline-session.js"></script>'), encoding='utf-8')
    files = {str(p.relative_to(out)).replace('\\','/'):digest(p) for p in out.rglob('*') if p.is_file()}
    manifest = {'model':'v124','backend_revision':args.backend_revision,'files':files,
                'cloud_accounts':False,'loopback_only':True,'data_folder':'data',
                'python':str(args.python.resolve())}
    (out/'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
    launcher = f'''@echo off
setlocal
set "ACRA_OFFLINE_PACKAGE=%~dp0"
"{args.python.resolve()}" "%~dp0offline_server.py"
if errorlevel 1 pause
endlocal
'''
    (out/'Start ACRA Offline.cmd').write_text(launcher, encoding='utf-8')
    (out/'READ ME.txt').write_text(
        'Double-click Start ACRA Offline.cmd on this laptop. Open http://127.0.0.1:8012/dashboard.\n'
        'No internet is needed after preparation. Keep this folder and the configured Python environment.\n'
        'This local backup does not sign in to cloud accounts. Do not enter your cloud password here.\n'
        'Images and records stay in the data subfolder. Do not distribute that folder with personal images.\n'
        'Close the server window or press Ctrl+C to stop. The hosted website remains separate.\n', encoding='utf-8')
    print(f'Prepared offline backup at {out}')
