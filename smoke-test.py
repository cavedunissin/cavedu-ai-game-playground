from pathlib import Path
from playwright.sync_api import sync_playwright
import json, struct, wave, os, tempfile
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'examples'; OUT.mkdir(exist_ok=True)
results=[]
def passed(name): results.append(name); print('PASS', name)
with sync_playwright() as p:
    executable=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium')
    browser=p.chromium.launch(executable_path=executable if Path(executable).exists() else None,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
    errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content((ROOT/'index.html').read_text())
    def lab(i):
        page.locator(f'[data-lab="{i-1}"]').click();page.wait_for_timeout(90)
    def download(selector,name):
        with page.expect_download() as d:page.locator(selector).click()
        path=OUT/name;d.value.save_as(path);return path
    def rng(id,v):page.locator('#'+id).evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("input",{bubbles:true}))}',str(v))
    assert page.locator('[data-lab]').count()==12
    for i in range(1,13):lab(i)
    assert not errors,errors;passed('All 12 labs render and switch without page errors')
    lab(1);page.locator('#knight').click(); box=page.locator('#cv').bounding_box();page.mouse.click(box['x']+52/640*box['width'],box['y']+52/400*box['height']); assert page.evaluate('state.pixels[17]')=='#64d8d1'; assert download('#export','character.png').read_bytes()[:8]==b'\x89PNG\r\n\x1a\n';passed('Character pixel edit and PNG export')
    lab(2);rng('j1',45);assert page.evaluate('state.rig[1]')==45;download('#rigexport','teaching-rig.json');passed('Rig joint control and JSON export')
    lab(3);rng('time',.25);rng('m1',55);page.locator('#key').click();assert page.evaluate('state.frames.some(f=>f.t===.25&&f.a[1]===55)');download('#export','motion.json');passed('Custom keyframe and motion export')
    lab(4);page.locator('#weapon').select_option('axe');page.locator('#shield').check();assert '32' in page.locator('#stats').inner_text();download('#export','equipment.json');passed('Equipment and attack/defense settings')
    lab(5);page.locator('#seed').fill('88');page.locator('#gen').click();assert page.evaluate('state.seed')==88;page.locator('#dark').click();assert page.evaluate('state.side')==1;download('#export','world.json');passed('Seeded dual-world maps and JSON export')
    lab(6);page.wait_for_timeout(350);x=page.evaluate('game.getStats().x');page.keyboard.down('d');page.wait_for_timeout(300);page.keyboard.up('d');assert page.evaluate('game.getStats().x')>x;page.wait_for_timeout(200);y=page.evaluate('game.getStats().y');page.keyboard.down('w');page.wait_for_timeout(140);page.keyboard.up('w');assert page.evaluate('game.getStats().y')<y;passed('Physics game moves and jumps')
    lab(7);page.locator('#ask').click();page.locator('#explore').click();page.locator('#explore').click();page.locator('#report').click();assert page.evaluate('state.npc.done');passed('Rule-based NPC memory and simulated quest')
    lab(8);page.locator('#burst').click();page.wait_for_timeout(60);assert '活躍粒子' in page.locator('#status').inner_text();download('#export','vfx.png');download('#config','vfx.json');passed('Particle emitter and exports')
    lab(9);page.locator('#coin').click();page.locator('#play').click();wav=download('#export','effect.wav');
    with wave.open(str(wav)) as f:assert f.getframerate()==44100 and f.getnframes()>0 and f.getnchannels()==1
    passed('Audio waveform and valid PCM WAV export')
    lab(10);page.locator('#shape').select_option('crystal');f=download('#export','asset.glb').read_bytes();magic,ver,total=struct.unpack_from('<4sII',f);assert magic==b'glTF' and ver==2 and total==len(f);jl,jt=struct.unpack_from('<II',f,12);gltf=json.loads(f[20:20+jl]);assert gltf['asset']['version']=='2.0' and gltf['accessors'][0]['count']==24;passed('3D mesh and GLB container structure')
    lab(11);box=page.locator('#cv').bounding_box();page.mouse.click(box['x']+box['width']*.8,box['y']+box['height']*.25);path=download('#export','retarget.json');assert json.loads(path.read_text())['angles'][1]>0;passed('Manual motion mapping and rig export')
    lab(12);page.locator('#title').fill('星界雙城 Demo');page.locator('#quest').fill('旅人，請尋找兩枚星晶。');proj=download('#project','demo-project.json');data=json.loads(proj.read_text());assert data['name']=='星界雙城 Demo' and data['equipment']=='axe' and data['seed']==88;page.locator('#file').set_input_files(str(proj));page.wait_for_timeout(100);assert page.evaluate('state.name')=='星界雙城 Demo';passed('Shared project save and reload')
    # Exercise portal, combat and win in a deterministic test map, without mutating exported demo.
    page.evaluate('''()=>{state.maps=[mapGen(88),mapGen(188,1)];state.maps[0]=Array(240).fill(0);state.maps[1]=Array(240).fill(0);for(let i=200;i<240;i++){state.maps[0][i]=1;state.maps[1][i]=1}state.maps[0][181]=2;state.maps[0][182]=2;state.maps[0][184]=3;state.maps[1][181]=2;state.maps[1][184]=3;state.speed=300;state.equipment='staff';setLab(11)}''')
    page.wait_for_timeout(450);page.keyboard.down('d');page.wait_for_timeout(280);page.keyboard.up('d');page.locator('#interact').click();page.wait_for_timeout(400);assert page.evaluate('game.getStats().side')==1;assert page.evaluate('game.getStats().coins')>=2
    page.keyboard.down('d');page.wait_for_timeout(1050);page.keyboard.up('d');page.keyboard.down('f');page.wait_for_timeout(2100);page.keyboard.up('f');assert page.evaluate('game.getStats().enemy')==0,page.evaluate('game.getStats()');page.keyboard.down('a');page.wait_for_timeout(2000);page.keyboard.up('a');page.locator('#interact').click();assert page.evaluate('game.getStats().won'),page.evaluate('game.getStats()');passed('Deterministic test map: collect, portal, combat, quest win')
    page.locator('#file').set_input_files(str(proj));page.wait_for_timeout(120);play=download('#export','playable-demo.html');page.screenshot(path=str(OUT/'composer-preview.png'))
    exported=browser.new_page();exported.on('pageerror',lambda e:errors.append(str(e)));exported.set_content(play.read_text());exported.wait_for_timeout(300);assert exported.title()=='星界雙城 Demo';x=exported.evaluate('game.getStats().x');exported.keyboard.down('d');exported.wait_for_timeout(350);exported.keyboard.up('d');assert exported.evaluate('game.getStats().x')>x;assert not errors,errors;passed('Exported standalone game opens and responds to keyboard')
    lab(1);page.screenshot(path=str(OUT/'studio-preview.png'));phone=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,device_scale_factor=1,has_touch=True);phone.on('pageerror',lambda e:errors.append(str(e)));phone.set_content((ROOT/'index.html').read_text());phone.locator('[data-lab="11"]').click();assert phone.evaluate('document.documentElement.scrollWidth <= innerWidth+1');assert not errors,errors;passed('390px mobile layout fits viewport')
    browser.close()
(ROOT/'TEST-RESULTS.md').write_text('# Chromium smoke test\n\n'+'\n'.join('- PASS: '+r for r in results)+'\n\nNo page errors recorded. Browser used set_content (file navigation blocked by environment policy); real camera, Safari, Unity/Phaser import, CDN models and GitHub Pages deployment not tested.\n',encoding='utf8')
