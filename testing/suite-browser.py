from playwright.sync_api import sync_playwright
import secrets
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=1400,height=950))
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('dialog',lambda d:d.accept())
 p.set_default_timeout(4000)
 p.goto('http://127.0.0.1:3401')
 def click(t):p.get_by_text(t,exact=True).first.click()
 def fill(**kw):
  for k,v in kw.items():p.fill('[name='+k+']',v)
 def visit(m):
  p.evaluate('m=>appOpen(m)',m)
  p.wait_for_function('m=>document.querySelector("section h1").textContent===catalog()[m].name',arg=m)
 click('Create a company workspace')
 fill(company='Hauzral Test',name='Owner',slug='smoke'+secrets.token_hex(4))
 p.click('#gate form button')

 p.wait_for_selector('text=All apps')
 p.click('aside button:has-text("All apps")')
 p.wait_for_selector('.tile')
 p.screenshot(path='/tmp/apps.png')
 print('Apps',p.locator('.tile').count())
 visit('projects')
 click('New project');fill(title='Kenya launch');click('Save project')
 click('Kenya launch');p.click('dialog [aria-label=Close]')
 visit('tasks')
 click('New task');fill(title='Reconcile receipts');p.select_option('[name=project]','1');click('Save task')
 click('Reconcile receipts');fill(text='First batch');click('Post comment')
 click('Reconcile receipts');p.wait_for_selector('text=First batch');p.click('dialog [aria-label=Close]')
 visit('leads')
 click('New lead');fill(title='Sample Ltd',email='test@example.org',phone='1234',source='Referral');p.select_option('[name=status]','Qualified');click('Save lead')
 click('Sample Ltd');click('Convert to customer')
 p.wait_for_selector('text=Customer created.')
 visit('forms');click('New form');fill(title='Survey',questions='What worked?\nHow can we improve?');p.select_option('[name=status]','Open');click('Save form')
 click('Survey');p.locator('[name=answer]').first.fill('Delivery');p.locator('[name=answer]').last.fill('Speed');click('Submit response')
 p.wait_for_selector('dialog',state='hidden')
 visit('sheets');click('New spreadsheet')
 fill(title='Revenue',topic='Weekly')
 p.fill('[aria-label=A1]','4');p.fill('[aria-label=B1]','7');p.fill('[aria-label=C1]','=SUM(A1:B1)')
 click('Save spreadsheet');click('Revenue');assert p.locator('dialog .sheetbox').inner_text().find('11')>=0
 p.click('dialog [aria-label=Close]')
 visit('slides');click('New presentation');fill(title='Demo',topic='Test',content='Title\nBody\n---\nNext slide')
 click('Save presentation');click('Demo');assert p.locator('dialog .slide').count()==2;p.click('dialog [aria-label=Close]')
 p.set_viewport_size(dict(width=390,height=840))
 for m in ['apps','calendar','reports','today','tasks','projects','forms']:
  p.evaluate('m=>appOpen(m)',m);p.wait_for_timeout(300)
  assert p.evaluate('document.body.scrollWidth<=innerWidth'),m
 p.screenshot(path='/tmp/phone.png')
 assert not errors,errors
 print('Passed browser checks.')
