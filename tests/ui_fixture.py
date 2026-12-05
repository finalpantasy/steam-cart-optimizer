"""Exercise the real planner UI in Chromium with a synthetic extension environment.
Not a live Steam, Chrome extension-installation, or retailer API test."""
import pathlib, tempfile
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'],timeout=8000)
    try:
        page=browser.new_page(viewport={'width':1180,'height':950});errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.set_content('<html><body style="background:#101923"><main id="planner" style="max-width:1120px;margin:20px auto"></main></body></html>')
        page.evaluate('''() => {const db={};globalThis.chrome={storage:{local:{get:async k=>({[k]:db[k]}),set:async o=>Object.assign(db,o),remove:async k=>delete db[k]}},runtime:{sendMessage:async()=>({ok:true})}};}''')
        for f in ['common.js','solver.js','providers.js']:page.add_script_tag(path=str(ROOT/'src'/f))
        page.evaluate('''() => {SCO.fetch=async u=>{const url=new URL(u), path=url.pathname,app=Number(url.searchParams.get('appids')),pkg=Number(url.searchParams.get('packageids'));
        if(path.includes('appdetails'))return JSON.stringify({[app]:{success:true,data:{name:app===1?'Example Base Game':'Example Map DLC',steam_appid:app,packages:[100+app],price_overview:{currency:'USD',final:1000}}}});
        if(path.includes('packagedetails'))return JSON.stringify({[pkg]:{success:true,data:{name:'Example SKU '+pkg,apps:[{id:pkg-100,name:'Example App '+(pkg-100)}],price:{currency:'USD',final:1000}}}});
        if(path.includes('/app/')||path.includes('/bundle/')){const data=JSON.stringify({m_bMustPurchaseAsSet:0,m_nDiscountPct:40,m_rgItems:[{m_nPackageID:101,m_rgIncludedAppIDs:[1],m_nFinalPriceWithBundleDiscount:600},{m_nPackageID:102,m_rgIncludedAppIDs:[2],m_nFinalPriceWithBundleDiscount:600}]});return `<h1>Example Double Bundle</h1><div data-ds-bundleid="500" data-ds-bundle-data='${data}'><h1>Buy Example Double Bundle</h1><div data-price-final="1200"></div></div>`;}
        throw Error('unexpected fixture request '+path);};}''')
        source=(ROOT/'src/ui.js').read_text().replace("const planner=location.protocol==='chrome-extension:'",'const planner=true')
        page.add_script_tag(content=source)
        page.get_by_role('heading',name='Purchase planner').wait_for(timeout=5000)
        page.get_by_placeholder('Steam app, package or bundle URLs / IDs (one per line)').fill('app/1\napp/2')
        page.get_by_role('button',name='Add products',exact=True).click()
        page.get_by_role('button',name='Optimize selected products').click()
        page.get_by_text('Scan complete.',exact=False).wait_for(timeout=5000)
        assert page.get_by_text('$12.00',exact=True).count()>=1
        assert page.get_by_text('Example Double Bundle',exact=True).count()>=1
        assert page.get_by_text('Coupons & voucher lookup',exact=False).count()>=1
        assert not errors,errors
        page.screenshot(path='/mnt/data/steam-cart-optimizer-v0.2.0-legacy-plan.png',full_page=True)
        print('PASS: Chromium fixture: planner, catalog discovery, $12.00 bundle solution, coupon section, no page errors.')
    finally:browser.close()
