"""Serve a prepared local backup. Never import this runner in the cloud app."""
from pathlib import Path
import hashlib
import json
import os
import sys


def create_app(package_dir=None, port=8012):
    package = Path(package_dir or os.environ['ACRA_OFFLINE_PACKAGE']).resolve()
    manifest = json.loads((package/'manifest.json').read_text(encoding='utf-8'))
    for relative, expected in manifest['files'].items():
        file = package/relative
        if not file.is_file():
            raise RuntimeError(f'Missing offline file: {relative}. Prepare the backup again while connected.')
        with file.open('rb') as stream:
            actual = hashlib.file_digest(stream, 'sha256').hexdigest()
        if actual != expected:
            raise RuntimeError(f'Offline file changed: {relative}. Prepare the backup again.')
    origin = f'http://127.0.0.1:{port}'
    # The backup is a separate local demonstration with no cloud credentials.
    os.environ.update(SKIP_AUTH='true', SUPABASE_URL='', SUPABASE_SERVICE_ROLE_KEY='',
                      SUPABASE_JWT_SECRET='', DATA_DIR=str(package/'data'), BASE_URL=origin,
                      CORS_ORIGINS=origin, SEG_MODEL_PATH=str(package/'acra_v124_1280.onnx'),
                      EXPOSE_DOCS='false')
    sys.path.insert(0, str(package/'backend'))
    from main import app
    from fastapi.responses import FileResponse, JSONResponse
    from fastapi.staticfiles import StaticFiles

    @app.middleware('http')
    async def local_only(request, call_next):
        host = request.headers.get('host', '')
        supplied_origin = request.headers.get('origin')
        if (host != f'127.0.0.1:{port}'
                or request.headers.get('sec-fetch-site') == 'cross-site'
                or (supplied_origin and supplied_origin != origin)
                or (request.method not in ('GET', 'HEAD', 'OPTIONS') and supplied_origin != origin)):
            return JSONResponse({'detail':'This backup accepts requests from its local page only.'}, status_code=403)
        response = await call_next(request)
        response.headers['Content-Security-Policy'] = (
            "default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; "
            "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; "
            "connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
        )
        return response

    # Existing API routes and generated local /static images retain priority.
    app.mount('/assets', StaticFiles(directory=package/'frontend/assets'), name='offline-assets')
    if (package/'frontend/media').is_dir():
        app.mount('/media', StaticFiles(directory=package/'frontend/media'), name='offline-media')

    @app.get('/offline-session.js', include_in_schema=False)
    def offline_session():
        return FileResponse(package/'frontend/offline-session.js', media_type='text/javascript')

    @app.get('/{path:path}', include_in_schema=False)
    def offline_page(path: str):
        if path in {'favicon.svg','favicon.png','favicon-32.png'}:
            return FileResponse(package/'frontend'/path)
        # Never expose local files or turn an invalid API URL into an HTML success.
        if path.startswith(('jobs/', 'static/', 'test-runs/', 'api/')) or '.' in path:
            return JSONResponse({'detail':'Not found'}, status_code=404)
        return FileResponse(package/'frontend/index.html', media_type='text/html')
    return app


if __name__ == '__main__':
    import uvicorn
    port = 8012
    app = create_app(port=port)
    print(f'Local v124 backup: http://127.0.0.1:{port}/dashboard')
    print('Cloud accounts are separate. Images stay in the local backup data folder.')
    print('Close this window or press Ctrl+C to stop.')
    uvicorn.run(app, host='127.0.0.1', port=port)
