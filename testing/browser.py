from playwright.sync_api import sync_playwright
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.on('pageerror',lambda e:print(e))
 p.set_default_timeout(2000)
 p.goto('http://127.0.0.1:3401')
 def click(t): p.get_by_text(t,exact=True).last.click()
 def fill(**kw):
  for k,v in kw.items():p.fill('[name='+k+']',v)
 click('Create a company workspace')
 fill(company='Example',name='Owner',slug='smoke')
 click('Create workspace')
 click('Customers');click('New customer');fill(name='Client',email='c@example.org',phone='0700000000');click('Save')
 click('Inventory');click('New product');fill(name='Laptop',price='116',stock='3',rate='16');click('Save')
 click('Orders');click('New order');fill(qty='2');click('Issue invoice')
 click('Invoices');click('View')
 assert p.get_by_text('Pesapal · Sandbox',exact=True).count()==1
 click('Create test checkout')
 p.wait_for_selector('text=Configure PESAPAL_SANDBOX')
 assert p.get_by_text('Start test invoice',exact=True).count()==1
 fill(amount='100',reference='TEST');p.select_option('[name=method]','M-Pesa');click('Record payment')
 click('Accounting');p.wait_for_timeout(400);print(p.inner_text('body')[-430:])
