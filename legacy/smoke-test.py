from playwright.sync_api import sync_playwright
from pathlib import Path
import json, zipfile
root=Path(__file__).resolve().parent; errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1440,'height':1050},accept_downloads=True);page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content((root/'ai-game-asset-studio.html').read_text());page.wait_for_timeout(500)
 print('init',page.locator('#nBones').text_content(),page.locator('#nParts').text_content(),errors)
 assert page.locator('#nBones').text_content()=='15'
 page.select_option('#charStyle','knight');page.locator('#charName').fill('Test Knight');page.click('#applyDesign');page.wait_for_timeout(200)
 page.click('#customClip');page.locator('#scrub').evaluate('(e)=>{e.value=500;e.dispatchEvent(new Event("input"))}');page.locator('#keyAngle').evaluate('(e)=>{e.value=-75;e.dispatchEvent(new Event("input"))}');page.click('#addKey');assert page.evaluate('keys.length')==3;assert abs(page.evaluate('customMotion(1).rot.upper_arm_R')+75*3.141592653589793/180)<.001
 with page.expect_download() as d: page.click('#saveProject')
 d.value.save_as(str(root/'demo-project.json')); data=json.loads((root/'demo-project.json').read_text());assert len(data['keys'])==3
 page.click('#demo');page.locator('#projectFile').set_input_files(str(root/'demo-project.json'));page.wait_for_function('document.getElementById("studioStatus").textContent.includes("已還原")');assert page.evaluate('keys.length')==3
 page.click('[data-tab=game]');page.wait_for_timeout(350);print('game',page.locator('#gameInfo').text_content());assert page.evaluate('Object.keys(gameFrames).length')==6
 x=page.evaluate('player.x');page.keyboard.down('ArrowRight');page.wait_for_timeout(450);page.keyboard.up('ArrowRight');assert page.evaluate('player.x')>x+15
 print('before jump',page.evaluate('player'),page.evaluate('document.activeElement.id'));page.keyboard.press('Space');page.wait_for_timeout(180);print('after jump',page.evaluate('player'),page.evaluate('[...pressed]'));assert page.evaluate('player.y')<380
 page.click('[data-tab=rig]');page.wait_for_timeout(100)
 with page.expect_download(timeout=60000) as d:page.click('#export')
 d.value.save_as(str(root/'demo-assets.zip'))
 with zipfile.ZipFile(root/'demo-assets.zip') as z:
  assert z.testzip() is None; m=json.loads(z.read('animation-manifest.json'));assert len(m['clips'])==6;assert 'custom-sheet.png' in z.namelist();print('zip entries',len(z.namelist()))
 page.screenshot(path='/tmp/studio-rig.png');page.click('[data-tab=design]');page.screenshot(path='/tmp/studio-design.png');page.click('[data-tab=game]');page.screenshot(path='/tmp/studio-game.png');print('errors',errors);assert not errors
 b.close()
