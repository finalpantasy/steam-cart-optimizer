"""Loads the unpacked MV3 extension in Chromium and runs a deterministic provider fixture."""
import tempfile, pathlib, json
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
with sync_playwright() as p, tempfile.TemporaryDirectory() as profile:
    context=p.chromium.launch_persistent_context(profile,executable_path='/usr/bin/chromium',headless=False,ignore_default_args=['--disable-extensions'],args=['--no-sandbox','--disable-extensions-except='+str(ROOT),'--load-extension='+str(ROOT)])
    try:
        worker=context.service_workers[0] if context.service_workers else context.wait_for_event('serviceworker',timeout=8000)
        extension_id=worker.url.split('/')[2]
        page=context.new_page(); errors=[]; page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto('chrome-extension://'+extension_id+'/planner.html')
        page.get_by_role('heading',name='Steam Cart Optimizer').wait_for(timeout=10000)
        page.get_by_role('button',name='PURCHASE PLAN',exact=True).click()
        # Real UI, synthetic catalog: no actual Steam account access or external network.
        page.evaluate('''() => {
          SCO.fetch=async u=>{
            const url=new URL(u), path=url.pathname;
            const app=Number(url.searchParams.get('appids'));
            const pkg=Number(url.searchParams.get('packageids'));
            if(path.includes('appdetails'))return JSON.stringify({[app]:{success:true,data:{name:app===1?'Example Base Game':'Example Map DLC',steam_appid:app,packages:[100+app],price_overview:{currency:'USD',final:1000}}}});
            if(path.includes('packagedetails'))return JSON.stringify({[pkg]:{success:true,data:{name:'Example SKU '+pkg,apps:[{id:pkg-100,name:'Example App '+(pkg-100)}],price:{currency:'USD',final:1000}}}});
            if(path.includes('storesearch'))return JSON.stringify({items:[{id:1,name:'Example Base Game'}]});
            if(path.includes('/app/')||path.includes('/bundle/')){const data=JSON.stringify({m_bMustPurchaseAsSet:0,m_nDiscountPct:40,m_rgItems:[{m_nPackageID:101,m_rgIncludedAppIDs:[1],m_nFinalPriceWithBundleDiscount:600},{m_nPackageID:102,m_rgIncludedAppIDs:[2],m_nFinalPriceWithBundleDiscount:600}]});return `<h1>Example Double Bundle</h1><div data-ds-bundleid="500" data-ds-bundle-data='${data}'><h1>Buy Example Double Bundle</h1><div data-price-final="1200"></div></div>`;}
            throw Error('unexpected fixture request '+path);
          };
        }''')
        page.get_by_placeholder('Steam app, package or bundle URLs / IDs (one per line)').fill('app/1\napp/2')
        page.get_by_role('button',name='Add products',exact=True).click()
        page.get_by_role('button',name='Optimize selected products').click()
        page.get_by_text('Scan complete.',exact=False).wait_for(timeout=10000)
        assert page.get_by_text('$12.00',exact=True).count()>=1, page.locator('body').inner_text()
        assert page.get_by_text('Example Double Bundle',exact=True).count()>=1
        assert page.get_by_text('Coupons & voucher lookup',exact=False).count()>=1
        assert not errors,errors
        page.screenshot(path='/mnt/data/steam-cart-optimizer-v0.2.0-browser-smoke.png',full_page=True)
        print('PASS: Chromium MV3 load, planner form, fixture discovery, bundle optimization ($12.00), coupon section, no JS page errors.')
    finally:context.close()
