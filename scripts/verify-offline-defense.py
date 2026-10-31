"""Verify a prepared backup with external sockets denied, using a real image."""
from pathlib import Path
import argparse
import json
import socket
import sys
import time

parser = argparse.ArgumentParser()
parser.add_argument('--package', type=Path, required=True)
parser.add_argument('--image', type=Path, required=True)
parser.add_argument('--reference', type=Path, required=True)
args = parser.parse_args()
package = args.package.resolve()
sys.path.insert(0, str(package))

# This subprocess can use local loopback only. Any cloud dependency fails.
original_connect = socket.socket.connect
external_attempts = []
def loopback_connect(sock, address):
    if isinstance(address, tuple) and address[0] not in {'127.0.0.1','::1','localhost'}:
        external_attempts.append(str(address))
        raise OSError('External network deliberately disabled for offline verification')
    return original_connect(sock, address)
socket.socket.connect = loopback_connect

from offline_server import create_app
from fastapi.testclient import TestClient
app = create_app(package)
started = time.perf_counter()
with TestClient(app, base_url='http://127.0.0.1:8012') as client:
    assert client.get('/health').json()['model_loaded']
    home = client.get('/dashboard')
    assert home.status_code == 200 and '/offline-session.js' in home.text
    assert client.get('/offline-session.js').status_code == 200
    assert client.get('/health', headers={'host':'evil.example'}).status_code == 403
    assert client.post('/process', headers={'origin':'https://evil.example'}).status_code == 403
    assert client.get('/manifest.json').status_code == 404
    response = client.post('/process',
        headers={'Origin':'http://127.0.0.1:8012'},
        data={'cvd_type':'deutan','severity':'0.8','conf_threshold':'0.25','seg_soft':'8.0'},
        files={'image':('offline-check.jpg', args.image.read_bytes(), 'image/jpeg')})
    assert response.status_code == 200, response.text
    result = response.json()
    reference = json.loads(args.reference.read_text())
    assert result['boxes'] == reference['boxes'], 'Offline predictions differ from selected deployed model path'
    assert result['metrics']['boxes_detected'] == len(result['boxes'])
    downloads = {}
    for key in ['original_url','corrected_url']:
        image = client.get(result[key])
        assert image.status_code == 200 and image.headers['content-type'].startswith('image/')
        downloads[key] = len(image.content)
    assert not external_attempts, external_attempts
    # This real-image verification record is disposable; preserve user data.
    deleted = client.delete(f"/jobs/{result['job_id']}", headers={'Origin':'http://127.0.0.1:8012'})
    assert deleted.status_code == 200
report = {'external_network_denied':True,'external_connection_attempts':external_attempts,
          'status':response.status_code,'boxes':len(result['boxes']),
          'same_boxes_as_deployed_export_smoke_test':True,'download_bytes':downloads,
          'cross_origin_post':403,'wrong_host':403,'manifest_exposed':False,
          'elapsed_seconds':time.perf_counter()-started,'browser_interaction_checked':False}
(package/'OFFLINE_VERIFIED.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report, indent=2))
