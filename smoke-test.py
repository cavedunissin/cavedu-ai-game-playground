from pathlib import Path
from playwright.sync_api import sync_playwright
import functools, http.server, json, os, socketserver, struct, threading, wave

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'examples'
OUT.mkdir(exist_ok=True)
results = []

def passed(name):
    results.append(name)
    print('PASS', name)

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
port = httpd.server_address[1]
thread = threading.Thread(target=httpd.serve_forever, daemon=True)
thread.start()

try:
    with sync_playwright() as p:
        executable = os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium')
        browser = p.chromium.launch(
            executable_path=executable if Path(executable).exists() else None,
            args=['--no-sandbox']
        )
        page = browser.new_page(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{port}/index.html', wait_until='domcontentloaded')
        page.wait_for_selector('[data-lab="12"]')

        def lab(i):
            page.locator(f'[data-lab="{i-1}"]').click()
            page.wait_for_timeout(90)

        def download(selector, name):
            with page.expect_download() as d:
                page.locator(selector).click()
            path = OUT / name
            d.value.save_as(path)
            return path

        def rng(id_, v):
            page.locator('#' + id_).evaluate(
                '(el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))}', str(v)
            )

        assert page.locator('[data-lab]').count() == 13
        for i in range(1, 13):
            lab(i)
        assert not errors, errors
        passed('All 13 labs render (Labs 01-12 offline core) without page errors')

        lab(1)
        assert page.evaluate('window.__CAVEDU_LAB__.getState().pixels.length') == 1024
        page.locator('#knight').click()
        assert download('#export', 'character.png').read_bytes()[:8] == b'\x89PNG\r\n\x1a\n'
        passed('32x32 Character template switch and PNG export')

        lab(2)
        rng('j1', 45)
        assert page.evaluate('window.__CAVEDU_LAB__.getState().rig[1]') == 45
        download('#rigexport', 'teaching-rig.json')
        passed('Rig joint control and JSON export')

        lab(3)
        rng('time', 0.25)
        rng('m1', 55)
        page.locator('#key').click()
        assert page.evaluate('window.__CAVEDU_LAB__.getState().frames.some(f=>f.t===.25&&f.a[1]===55)')
        download('#export', 'motion.json')
        passed('Custom keyframe and motion export')

        lab(4)
        page.locator('#weapon').select_option('axe')
        page.locator('#shield').check()
        assert '32' in page.locator('#stats').inner_text()
        download('#export', 'equipment.json')
        passed('Equipment firing range and attack/shield settings')

        lab(5)
        assert '5/5 可達' in page.locator('#reachBox').inner_text()
        page.locator('#seed').fill('88')
        page.locator('#gen').click()
        assert page.evaluate('window.__CAVEDU_LAB__.getState().seed') == 88
        page.locator('#dark').click()
        assert page.evaluate('window.__CAVEDU_LAB__.getState().side') == 1
        download('#export', 'world.json')
        passed('Seeded dual-world 5/5 reachable maps and JSON export')

        lab(6)
        page.wait_for_timeout(350)
        x0 = page.evaluate('window.__CAVEDU_LAB__.getGame().getStats().x')
        page.keyboard.down('d')
        page.wait_for_timeout(300)
        page.keyboard.up('d')
        assert page.evaluate('window.__CAVEDU_LAB__.getGame().getStats().x') > x0
        page.locator('#styleRig').click()
        assert page.evaluate('window.__CAVEDU_LAB__.getState().renderStyle') == 'rig'
        passed('Physics game moves and toggles articulated rig mode')

        lab(7)
        page.locator('#ask').click()
        page.locator('#explore').click()
        page.locator('#explore').click()
        page.locator('#report').click()
        assert page.evaluate('window.__CAVEDU_LAB__.getState().npc.done')
        passed('Rule-based NPC memory and quest truth-source guard')

        lab(8)
        page.locator('#burst').click()
        page.wait_for_timeout(60)
        assert '活躍粒子' in page.locator('#status').inner_text()
        download('#export', 'vfx.png')
        download('#config', 'vfx.json')
        passed('Particle emitter and exports')

        lab(9)
        page.locator('#coin').click()
        wav = download('#export', 'effect.wav')
        with wave.open(str(wav)) as f:
            assert f.getframerate() == 44100 and f.getnframes() > 0 and f.getnchannels() == 1
        passed('Audio waveform and valid PCM WAV export')

        lab(10)
        page.locator('#preHappy').click()
        f = download('#export', 'asset.glb').read_bytes()
        magic, ver, total = struct.unpack_from('<4sII', f)
        assert magic == b'glTF' and ver == 2 and total == len(f)
        passed('3D Blendshape mixer and GLB 2.0 binary export')

        lab(11)
        box = page.locator('#cv').bounding_box()
        page.mouse.click(box['x'] + box['width'] * 0.8, box['y'] + box['height'] * 0.25)
        path = download('#export', 'retarget.json')
        assert json.loads(path.read_text())['angles'][1] > 0
        passed('Manual motion mapping and rig export')

        lab(12)
        page.locator('#title').fill('星界雙城 Demo')
        proj = download('#project', 'demo-project.json')
        data = json.loads(proj.read_text())
        assert data['v'] == 2 and data['name'] == '星界雙城 Demo'
        play = download('#export', 'playable-demo.html')
        exported = browser.new_page()
        exported.on('pageerror', lambda e: errors.append(str(e)))
        exported.set_content(play.read_text())
        exported.wait_for_timeout(300)
        assert not errors, errors
        passed('Composer project v2 export and standalone playable HTML')

        phone = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True)
        phone.on('pageerror', lambda e: errors.append(str(e)))
        phone.goto(f'http://127.0.0.1:{port}/index.html', wait_until='domcontentloaded')
        phone.wait_for_selector('[data-lab="11"]')
        phone.locator('[data-lab="11"]').click()
        assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not errors, errors
        passed('390px mobile layout fits viewport')

        browser.close()
finally:
    httpd.shutdown()
