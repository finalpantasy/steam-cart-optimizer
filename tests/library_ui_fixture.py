"""Real UI/solver test in Chromium with synthetic Steam and provider data (not an account or live price test)."""
import pathlib, html, os
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('SCO_CHROMIUM_PATH','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'],timeout=8000)
    try:
        page=browser.new_page(viewport={'width':1480,'height':1010},device_scale_factor=1);errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.set_content('<html><head></head><body><main id="planner"></main></body></html>')
        page.add_style_tag(path=str(ROOT/'planner.css'))
        # Fixture artwork is deliberately synthetic. Production UI uses Steam CDN art.
        names={1:'Northern Freight',2:'Pacific Highway',3:'Frontier Rail',4:'Open Skies',5:'Coastal Expedition',6:'Mountain Rally',7:'Ocean Explorer',11:'Alpine Pass',12:'Baltic Routes',13:'Coastal Cargo',14:'Australian Paint Jobs Pack',15:'Nordic Horizons',16:'Classic Paints',17:'Industrial Cargo',21:'Desert Roads',22:'Pacific North',23:'City Cargo'}
        def art(route):
            url=route.request.url;id=next((int(i) for i in url.split('/') if i.isdigit()),1);name=html.escape(names.get(id,'Example'))
            hue=(id*43+190)%360
            svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 360"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="hsl({hue},35%,42%)"/><stop offset="1" stop-color="#111b2a"/></linearGradient></defs><rect width="760" height="360" fill="url(#g)"/><circle cx="575" cy="85" r="63" fill="#fff" opacity=".12"/><path d="M0 240L180 110L295 220L440 90L600 210L760 110V360H0Z" fill="#0c1c2a" opacity=".65"/><path d="M0 270L230 175L350 245L510 160L760 265V360H0Z" fill="#304456"/><path d="M275 360L410 240L445 240L540 360Z" fill="#151d26"/><path d="M403 360L425 265" stroke="#e4ca84" stroke-width="5" stroke-dasharray="20 14"/><text x="30" y="55" font-size="28" font-family="Arial" fill="#fff" font-weight="700">{name.upper()}</text></svg>'''
            route.fulfill(status=200,content_type='image/svg+xml',body=svg)
        page.route('https://cdn.cloudflare.steamstatic.com/**',art);page.route('https://shared.fastly.steamstatic.com/**',art)
        page.evaluate('''() => {const db={ownershipSnapshot:{known:true,account:'76561198000000000',country:'US',apps:[1,2,3,4,5,6,7,11,16,21],packages:[111],wishlist:[],time:Date.now()},plannerRefs:['app/22'],productNames:{'app/22':'Pacific Highway – Pacific North'},dlcExcludedTitles:'Coastal'};const listeners=[];globalThis.chrome={storage:{onChanged:{addListener:f=>listeners.push(f)},local:{get:async k=>({[k]:db[k]}),set:async o=>{const changes={};for(const k in o){changes[k]={oldValue:db[k],newValue:o[k]};db[k]=o[k];}for(const f of listeners)f(changes,'local');},remove:async k=>delete db[k]}},runtime:{sendMessage:async()=>({ok:true})}};}''')
        for f in ['common.js','solver.js','providers.js','library.js','library-ui.js']:page.add_script_tag(path=str(ROOT/'src'/f))
        page.evaluate('''(names) => {const parent=id=>id>=21?2:id>=11?1:null;const title=id=>parent(id)?names[parent(id)]+' – '+names[id]:names[id];SCO.fetch=async u=>{const url=new URL(u),path=url.pathname,app=Number(url.searchParams.get('appids')),pkg=Number(url.searchParams.get('packageids'));
        if(path.includes('GetItems')){const ids=JSON.parse(url.searchParams.get('input_json')).ids.map(x=>x.appid);return JSON.stringify({response:{store_items:ids.map(id=>({appid:id,success:1,name:title(id),type:parent(id)?4:0,related_items:{parent_appid:parent(id)},best_purchase_option:{formatted_final_price:id===12?'$9.99':'$14.99',discount_pct:id===12?50:0}}))}});}
        if(path.includes('appdetails'))return JSON.stringify({[app]:{success:true,data:{name:title(app),steam_appid:app,type:parent(app)?'dlc':'game',fullgame:parent(app)?{appid:parent(app)}:null,dlc:app===1?[11,12,13,14,15,16,17]:app===2?[21,22,23]:[],packages:[100+app],price_overview:{currency:'USD',final:1000}}}});
        if(path.includes('packagedetails'))return JSON.stringify({[pkg]:{success:true,data:{name:title(pkg-100),apps:[{id:pkg-100,name:title(pkg-100)}],price:{currency:'USD',final:1000}}}});
        if(path.includes('/app/')||path.includes('/bundle/')){const data=JSON.stringify({m_bMustPurchaseAsSet:0,m_nDiscountPct:40,m_rgItems:[{m_nPackageID:112,m_rgIncludedAppIDs:[12],m_nFinalPriceWithBundleDiscount:600},{m_nPackageID:113,m_rgIncludedAppIDs:[13],m_nFinalPriceWithBundleDiscount:600}]});return `<h1>Northern Freight Expansion Bundle</h1><div data-ds-bundleid="500" data-ds-bundle-data='${data}'><h1>Buy Northern Freight Expansion Bundle</h1><div data-price-final="1200"></div></div>`;}
        throw Error('unexpected fixture request '+path);};}''',{str(k):v for k,v in names.items()})
        page.add_script_tag(content=(ROOT/'src/ui.js').read_text(encoding='utf-8').replace("const planner=location.protocol==='chrome-extension:'",'const planner=true'))
        page.get_by_role('heading',name='Steam Cart Optimizer',exact=True).wait_for(timeout=5000)
        page.locator('.lib-game').filter(has_text='Northern Freight').click()
        page.get_by_role('button',name='Missing (5)',exact=True).wait_for(timeout=5000)
        assert page.get_by_role('button',name='Hide paint jobs').count()==0, 'a game-specific button is still in the library'
        assert page.locator('#sco-dlc-include-suggestions option[value="Australian Paint Jobs Pack"]').count()==1
        scroller=page.locator('.lib-dlcs')
        scroller.evaluate("element => { element.style.maxHeight='120px'; }")
        cargo=page.get_by_role('checkbox',name='Select Northern Freight – Industrial Cargo',exact=True)
        cargo.scroll_into_view_if_needed()
        position=scroller.evaluate('element => element.scrollTop')
        assert position>0, 'fixture must scroll before selecting'
        cargo.focus()
        cargo.press('Space')
        scroller.locator('.lib-dlc.selected').filter(has_text='Industrial Cargo').wait_for()
        assert scroller.evaluate('element => element.scrollTop')==position, 'selecting DLC reset the list scroll'
        assert cargo.evaluate('element => element.getRootNode().activeElement === element'), 'selecting DLC lost keyboard focus'
        cargo.uncheck()
        scroller.evaluate("element => { element.style.maxHeight=''; }")
        include=page.get_by_label('Include DLC titles',exact=True)
        exclude=page.get_by_label('Exclude DLC titles',exact=True)
        include.fill('Baltic, paint')
        assert scroller.locator('.lib-dlc').count()==2
        assert page.locator('#sco-dlc-include-suggestions option').count()>0
        exclude.fill('paint job')
        assert scroller.locator('.lib-dlc').count()==1
        page.get_by_role('button',name='Select visible missing',exact=True).click()
        assert page.get_by_role('checkbox',name='Select Northern Freight – Baltic Routes',exact=True).is_checked()
        include.fill('')
        exclude.fill('paint job, nordic')
        assert scroller.locator('.lib-dlc').count()==3
        page.get_by_text('Saved filters',exact=True).click()
        presets=page.get_by_label('Saved DLC filters',exact=True)
        assert presets.locator('option').filter(has_text='Imported exclusions').count()==1
        page.get_by_label('Filter name',exact=True).fill('Skip cosmetics and Nordic')
        page.get_by_role('button',name='Save filter',exact=True).click()
        presets.locator('option').filter(has_text='Skip cosmetics and Nordic').wait_for(state='attached',timeout=5000)
        stored=page.evaluate("async () => (await chrome.storage.local.get('dlcFilterPresets')).dlcFilterPresets")
        assert {'name':'Skip cosmetics and Nordic','include':'','exclude':'paint job, nordic'} in stored
        page.get_by_role('button',name='Clear title filters',exact=True).click()
        page.get_by_role('checkbox',name='Select Northern Freight – Coastal Cargo',exact=True).check()
        assert page.get_by_role('checkbox',name='Select Northern Freight – Baltic Routes',exact=True).is_checked()
        page.get_by_role('button',name='Owned (2)',exact=True).click()
        assert page.get_by_role('checkbox',name='Owned: Northern Freight – Alpine Pass',exact=True).is_disabled()
        page.get_by_role('button',name='All (7)',exact=True).click()
        page.get_by_placeholder('Search your games…').fill('Pacific')
        assert page.locator('.lib-game').filter(has_text='Pacific Highway').count()==1
        page.locator('.lib-game').filter(has_text='Pacific Highway').click()
        page.get_by_role('button',name='Missing (2)',exact=True).wait_for(timeout=5000)
        assert exclude.input_value()==''
        assert page.locator('#sco-dlc-include-suggestions option[value="Australian Paint Jobs Pack"]').count()==0
        page.get_by_text('Saved filters',exact=True).click()
        presets.select_option(label='Skip cosmetics and Nordic')
        assert exclude.input_value()=='paint job, nordic'
        assert page.get_by_role('checkbox',name='Select Pacific Highway – Pacific North',exact=True).is_checked()
        page.get_by_placeholder('Search your games…').fill('')
        page.locator('.lib-game').filter(has_text='Northern Freight').click()
        page.get_by_role('button',name='All (7)',exact=True).click()
        page.wait_for_timeout(600)
        if os.environ.get('SCO_FIXTURE_SCREENSHOTS'):
            page.screenshot(path=str(pathlib.Path(os.environ['SCO_FIXTURE_SCREENSHOTS'])/'steam-library.png'),full_page=True)
        page.get_by_role('button',name='Optimize purchase  →',exact=True).click()
        page.get_by_text('Scan complete.',exact=False).wait_for(timeout=8000)
        assert page.get_by_text('$22.00',exact=True).count()>=1, 'expected bundle plus other DLC for $22'
        assert page.get_by_text('Northern Freight Expansion Bundle',exact=True).count()>=1
        assert page.get_by_text('Coupons & voucher lookup',exact=False).count()>=1
        if os.environ.get('SCO_FIXTURE_SCREENSHOTS'):
            page.screenshot(path=str(pathlib.Path(os.environ['SCO_FIXTURE_SCREENSHOTS'])/'steam-plan.png'),full_page=True)
        page.evaluate('''() => {
          const steamFetch=SCO.fetch;
          SCO.fetch=async value=>{
            const url=new URL(value);
            if(url.hostname==='www.cheapshark.com'){
              const data=url.pathname.endsWith('/stores')?[{storeID:'2',storeName:'Fixture retailer',isActive:1}]:[{steamAppID:12,storeID:'2',salePrice:'2.00',dealID:'fixture'}];
              return JSON.stringify(data);
            }
            if(url.hostname==='superduperbundle.com'){
              return JSON.stringify({results:[{steam_app_id:13,currency:'USD',url:'https://superduperbundle.com/game/coastal-cargo/',offers:[{store:'fixture',store_name:'Fixture retailer',store_type:'official',drm:'Steam',region:'Global',price:3,checked_at:new Date().toISOString()}]}]});
            }
            return steamFetch(value);
          };
        }''')
        page.get_by_role('button',name='MY LIBRARY',exact=True).click()
        page.get_by_role('combobox',name='Purchase sources',exact=True).select_option('keyfree')
        page.get_by_role('button',name='Optimize purchase  →',exact=True).click()
        estimate=page.locator('.stat').filter(has_text='No-key retailers')
        estimate.get_by_text('$15.00',exact=True).wait_for(timeout=8000)
        assert not errors,errors
        print('PASS: DLC scroll, custom title filters, saved filter reuse across games, legacy exclusions, filtered bulk selection, and both purchase plans.')
    finally:browser.close()
