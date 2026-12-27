import sys, os, threading, functools, http.server, socketserver, json, re
from playwright.sync_api import sync_playwright
ROOT=sys.argv[1] if len(sys.argv)>1 else "/home/claude/studyspace-website"
VISUAL_DIR=os.path.join(ROOT,"artifacts","visual-review")
os.makedirs(VISUAL_DIR,exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
socketserver.TCPServer.allow_reuse_address=True
srv=socketserver.TCPServer(("127.0.0.1",8780),functools.partial(H,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
B="http://127.0.0.1:8780/"
R=[]
def ok(name,cond,detail=""): R.append((name,bool(cond),detail)); 
with sync_playwright() as p:
    b=p.chromium.launch()
    def page(w=1440,h=900,**kw):
        c=b.new_context(viewport={"width":w,"height":h},**kw); q=c.new_page(); q.errs=[]
        q.on("pageerror",lambda e: q.errs.append(str(e))); q.on("console",lambda m: q.errs.append(m.text) if m.type=="error" else None)
        return c,q
    def ready(q): q.goto(B); q.wait_for_selector("body.splash-dismissed",timeout=8000); q.wait_for_timeout(500)
    def capture_visual(q,name):
        q.screenshot(path=os.path.join(VISUAL_DIR,name),animations="disabled")
    # --- desktop ---
    c,q=page(); ready(q)
    capture_visual(q,"desktop-hero.png")
    ok("Splash plays then hides, header logo present", q.evaluate("getComputedStyle(document.getElementById('splash')).visibility")=="hidden" and q.locator(".site-header .brand-mark img").count()==1)
    # Desktop geometry and the shared Study Space dimensional design.
    design=q.evaluate("""(()=>{
      const card=document.querySelector('#services .service-card');
      const button=document.querySelector('.button-primary');
      const panel=document.querySelector('#panel-start');
      const cs=getComputedStyle(card), bs=getComputedStyle(button), ps=getComputedStyle(panel);
      const navEl=document.querySelector('.desktop-nav');
      const brandEl=document.querySelector('.site-header .brand');
      const actionsEl=document.querySelector('.header-actions');
      const barEl=document.querySelector('.header-bar');
      const nav=navEl.getBoundingClientRect();
      const brand=brandEl.getBoundingClientRect();
      const actions=actionsEl.getBoundingClientRect();
      const bar=barEl.getBoundingClientRect();
      const cards=[...document.querySelectorAll('#services .service-card')].map(e=>e.getBoundingClientRect());
      const rows=[...new Set(cards.map(r=>Math.round(r.top)))];
      const overlap=cards.some((a,i)=>cards.slice(i+1).some(b=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1));
      return {
        card3d:cs.transformStyle==='preserve-3d',
        cardShadow:cs.boxShadow!=='none',
        cardRadius:parseFloat(cs.borderTopLeftRadius)>=16,
        buttonMotion:parseFloat(bs.transitionDuration)>0.05,
        panelAnimation:ps.animationName!=='none',
        headerSeparated:brand.right<=nav.left+2&&nav.right<=actions.left+2,
        logoOutsideBar:!barEl.contains(brandEl)&&brand.right<bar.left,
        headerBarFits:bar.width<=innerWidth&&barEl.scrollWidth<=barEl.clientWidth+2,
        navAndActionsInsideBar:barEl.contains(navEl)&&barEl.contains(actionsEl),
        gridRows:rows.length,
        gridOverlap:overlap,
        noPageOverflow:document.documentElement.scrollWidth<=innerWidth,
        sectionsFit:[...document.querySelectorAll('main>.section .wrap')].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})
      };
    })()""")
    ok("3D cards use raised surfaces, rounded corners and preserved depth", design["card3d"] and design["cardShadow"] and design["cardRadius"], str(design))
    ok("Buttons and tab panels have purposeful transitions", design["buttonMotion"] and design["panelAnimation"], str(design))
    ok("Desktop header groups do not overlap", design["headerSeparated"], str(design))
    ok("Logo stays on the far left outside the navigation bar", design["logoOutsideBar"], str(design))
    ok("Navigation bar fits its links and account actions", design["headerBarFits"] and design["navAndActionsInsideBar"], str(design))
    ok("Feature cards form four balanced, non-overlapping rows", design["gridRows"]==4 and not design["gridOverlap"], str(design))
    ok("Desktop sections fit the viewport without horizontal overflow", design["noPageOverflow"] and design["sectionsFit"], str(design))
    # nav links scroll to their sections
    for label,href in [("Platform","#platform"),("Pathways","#pathways"),("Pricing","#pricing"),("FAQ","#faq")]:
        q.click(f".desktop-nav a[href='{href}']"); q.wait_for_timeout(900)
        top=q.evaluate(f"document.querySelector('{href}').getBoundingClientRect().top")
        ok(f"Header link '{label}' scrolls to section", -50<top<400, f"top={top:.0f}")
    for key in ("students","parents","teachers"):
        q.click(f".desktop-nav a[data-audience='{key}']"); q.wait_for_timeout(1000)
        ok(f"Header '{key.title()}' opens that audience tab", q.evaluate(f"!document.getElementById('{key}').hidden && document.getElementById('tab-{key}').getAttribute('aria-selected')=='true'"))
    # showcase tabs
    q.evaluate("document.getElementById('platform').scrollIntoView()"); q.wait_for_timeout(400)
    for tid,pid in [("tab-learn","panel-learn"),("tab-class","panel-class"),("tab-practise","panel-practise"),("tab-start","panel-start")]:
        q.click("#"+tid); q.wait_for_timeout(700)
        loaded=q.evaluate(f"(()=>{{const i=document.querySelector('#{pid} img');return i.complete&&i.naturalWidth>0}})()")
        ok(f"Showcase tab {tid} shows its screenshot", q.evaluate(f"!document.getElementById('{pid}').hidden") and loaded)
    q.focus("#tab-start"); q.keyboard.press("ArrowRight"); q.keyboard.press("End")
    ok("Tabs: arrow and End keys move focus", q.evaluate("document.activeElement.id")=="tab-practise")
    # FAQ
    n=q.locator(".faq-item").count(); q.evaluate("document.getElementById('faq').scrollIntoView()")
    opened=0
    for i in range(n):
        d=q.locator(".faq-item").nth(i); d.locator("summary").click(); q.wait_for_timeout(60)
        if d.evaluate("e=>e.open && e.querySelector('.faq-answer').offsetHeight>0"): opened+=1
        d.locator("summary").click()
    ok(f"All {n} FAQ items open and close", opened==n==15, f"{opened}/{n}")
    # pricing links
    q.evaluate("document.getElementById('pricing').scrollIntoView({behavior:'instant',block:'start'})"); q.wait_for_timeout(650)
    capture_visual(q,"desktop-pricing.png")
    pl=q.evaluate("[...document.querySelectorAll('.price-card a')].map(a=>a.href)")
    ok("3 pricing plans each link to WhatsApp", len(pl)==3 and all("wa.me/26879940955" in x for x in pl))
    # contact form
    q.evaluate("document.getElementById('contact').scrollIntoView({behavior:'instant',block:'start'})"); q.wait_for_timeout(650)
    capture_visual(q,"desktop-contact.png")
    nav=[]; q.evaluate("window.__nav=[]; window.open=(u)=>{window.__nav.push(u)}; 0")
    q.click("#contactForm button[type=submit]"); q.wait_for_timeout(650)
    ok("Form blocks submit when empty", q.evaluate("!document.getElementById('contactForm').checkValidity()") and q.evaluate("window.__nav.length")==0)
    q.fill("#contactName","Test Parent"); q.fill("#contactEmail","test@example.com"); q.select_option("#contactRole","Parent or guardian"); q.fill("#contactMessage","How do I register my child?")
    q.click("#contactWhatsApp"); q.wait_for_timeout(650)
    wa=q.evaluate("window.__nav[0]||''")
    ok("'Send on WhatsApp' builds the right wa.me message", wa.startswith("https://wa.me/26879940955?text=") and "Test%20Parent" in wa and "register%20my%20child" in wa)
    c2,q2=page(); ready(q2); q2.evaluate("document.getElementById('contact').scrollIntoView()")
    q2.fill("#contactName","Test Parent"); q2.fill("#contactEmail","test@example.com"); q2.fill("#contactMessage","Hello there")
    # capture mailto by routing
    mail=[]
    q2.on("request",lambda r: mail.append(r.url) if r.url.startswith("mailto:") else None)
    q2.evaluate("document.getElementById('contactForm').addEventListener('submit',e=>{window.__submitted=true},{once:true})")
    try: q2.click("#contactForm button[type=submit]"); q2.wait_for_timeout(400)
    except Exception as e: pass
    ok("'Prepare email' passes validation and submits", q2.evaluate("window.__submitted===true") if True else False)
    c2.close()
    # back to top, progress
    q.evaluate("window.scrollTo(0,3000)"); q.wait_for_timeout(500)
    vis=q.evaluate("document.getElementById('backTop').classList.contains('visible')"); w=q.evaluate("parseFloat(document.getElementById('scrollProgress').style.width)")
    ok("Back-to-top appears and scroll-progress bar grows", vis and w>5, f"progress={w:.0f}%")
    q.click("#backTop"); q.wait_for_timeout(1200)
    ok("Back-to-top returns to the top", q.evaluate("window.scrollY")<20)
    # glow + tilt
    q.evaluate("document.getElementById('services').scrollIntoView({behavior:'instant',block:'start'})"); q.wait_for_timeout(650)
    capture_visual(q,"desktop-services.png")
    hover_card=q.locator("#services .service-card").nth(2)
    hover_card.scroll_into_view_if_needed(); q.wait_for_timeout(350)
    box=hover_card.bounding_box(); q.mouse.move(box["x"]+box["width"]*.8,box["y"]+box["height"]*.3); q.wait_for_timeout(450)
    pointerState=q.evaluate("""(()=>{
      const glow=document.getElementById("cursorGlow");
      const card=document.querySelectorAll(".service-card")[2];
      return {
        finePointer:matchMedia("(any-hover:hover) and (any-pointer:fine)").matches,
        primaryPointer:matchMedia("(hover:hover) and (pointer:fine)").matches,
        glowDisplay:getComputedStyle(glow).display,
        glowOpacity:getComputedStyle(glow).opacity,
        glowInlineOpacity:glow.style.opacity,
        cardTransform:card.style.transform,
        cardHover:card.matches(":hover")
      };
    })()""")
    ok("Cursor glow follows the pointer", float(pointerState["glowOpacity"])>0.5, str(pointerState))
    ok("Service cards tilt in 3D on hover", "perspective" in pointerState["cardTransform"], str(pointerState))
    q.mouse.move(5,5); q.wait_for_timeout(650)
    ok("Tilt resets when the pointer leaves", q.evaluate("document.querySelectorAll('.service-card')[2].style.transform")=="")
    ok("Hero uses one Student app screen without floating image overlays", q.locator("#heroStage .device-shot").count()==1 and q.locator("#heroStage .float-plan, #heroStage .float-mia").count()==0)
    ok("12 learner feature cards present and staff Monitor is separate",
       q.locator("#services .service-card").count()==12
       and q.locator("#services").get_by_text("Study Space Monitor").count()==0
       and q.locator(".footer-nav").get_by_text("Monitor (staff)").count()==1)
    ok("Footer year is automatic", q.inner_text("#year")==str(__import__('datetime').date.today().year))
    ok("No JavaScript errors on desktop", not q.errs, str(q.errs[:2])); c.close()
    # --- tablet: header switches to the drawer before links become cramped ---
    ct,qt=page(820,1180); ready(qt)
    capture_visual(qt,"tablet-hero.png")
    qt.evaluate("document.getElementById('services').scrollIntoView({behavior:'instant',block:'start'})"); qt.wait_for_timeout(200)
    capture_visual(qt,"tablet-services.png")
    tablet=qt.evaluate("""(()=>{
      const nav=getComputedStyle(document.querySelector('.desktop-nav'));
      const menu=getComputedStyle(document.querySelector('#menuToggle'));
      const grid=getComputedStyle(document.querySelector('#services .service-suite-grid'));
      return {navHidden:nav.display==='none',menuVisible:menu.display!=='none',
              columns:grid.gridTemplateColumns.split(' ').length,
              noOverflow:document.documentElement.scrollWidth<=innerWidth};
    })()""")
    ok("Tablet uses the compact navigation and a two-column feature grid",
       tablet["navHidden"] and tablet["menuVisible"] and tablet["columns"]==2 and tablet["noOverflow"],str(tablet))
    ok("Tablet sections do not overflow horizontally",
       qt.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    ct.close()
    # --- offline banner ---
    c,q=page(); ready(q)
    c.set_offline(True); q.wait_for_timeout(500); off=q.inner_text("#connectionStatus")
    c.set_offline(False); q.wait_for_timeout(500); on=q.inner_text("#connectionStatus")
    ok("Offline then online banners appear", "Connection lost" in off and "Back online" in on, f"{off[:16]!r} / {on[:12]!r}"); c.close()
    # --- mobile ---
    c,q=page(390,844,has_touch=True,is_mobile=True); ready(q)
    capture_visual(q,"mobile-hero.png")
    for section,name in [("services","mobile-services.png"),("pricing","mobile-pricing.png"),("contact","mobile-contact.png")]:
        q.evaluate(f"document.getElementById('{section}').scrollIntoView({{behavior:'instant',block:'start'}})")
        q.wait_for_timeout(650)
        capture_visual(q,name)
    q.evaluate("window.scrollTo({top:0,behavior:'instant'})")
    q.wait_for_timeout(300)
    links=q.evaluate("[...document.querySelectorAll('#mobileNav .mobile-nav-links a')].map(a=>a.getAttribute('href'))")
    ok("Drawer lists every section (incl. Reviews, About)", all(x in links for x in ["#platform","#services","#pathways","#pricing","#stories","#about","#faq","#contact"]), str(links))
    q.locator("#menuToggle").focus()
    q.evaluate("""() => {
      window.__navFocusProbe = [];
      document.addEventListener("keydown", event => {
        if (event.key === "Tab") window.__navFocusProbe.push({
          shift: event.shiftKey,
          activeId: document.activeElement?.id || "",
          activeHref: document.activeElement?.getAttribute("href") || "",
          activeTag: document.activeElement?.tagName || "",
          defaultPrevented: event.defaultPrevented,
          drawerOpen: document.getElementById("mobileNav")?.classList.contains("open"),
          drawerVisibility: getComputedStyle(document.getElementById("mobileNav")).visibility,
          firstVisibility: getComputedStyle(document.querySelector("#mobileNav .mobile-nav-links a")).visibility
        });
      }, true);
    }""")
    q.keyboard.press("Enter")
    q.wait_for_function("document.getElementById('mobileNav').classList.contains('open')", timeout=2500)
    open_state=q.evaluate("""(() => {
      const nav=document.getElementById('mobileNav');
      const first=nav.querySelector('.mobile-nav-links a');
      const last=[...nav.querySelectorAll('a')].at(-1);
      return {expanded:document.getElementById('menuToggle').getAttribute('aria-expanded'),
              activeId:document.activeElement?.id||'',activeTag:document.activeElement?.tagName||'',
              firstTabIndex:first?.tabIndex,lastTabIndex:last?.tabIndex,
              visibility:getComputedStyle(nav).visibility,transform:getComputedStyle(nav).transform};
    })()""")
    ok("Keyboard activation opens the drawer and keeps its toggle expanded",
       open_state["expanded"]=="true" and q.evaluate("document.body.classList.contains('nav-open')"), str(open_state))
    q.keyboard.press("Tab")
    tab_state=q.evaluate("""(() => {
      const nav=document.getElementById('mobileNav');
      const first=nav.querySelector('.mobile-nav-links a');
      return {activeIsFirst:document.activeElement===first,activeId:document.activeElement?.id||'',
              activeHref:document.activeElement?.getAttribute('href')||'',activeTag:document.activeElement?.tagName||'',
              firstTabIndex:first?.tabIndex,probe:window.__navFocusProbe};
    })()""")
    direct_focus=q.evaluate("""(() => {
      const first=document.querySelector('#mobileNav .mobile-nav-links a');
      first?.focus({preventScroll:true});
      return {activeIsFirst:document.activeElement===first,visibility:getComputedStyle(document.getElementById('mobileNav')).visibility,
              firstVisibility:first?getComputedStyle(first).visibility:null,tabIndex:first?.tabIndex};
    })()""")
    print("MOBILE DRAWER FOCUS DIAGNOSTIC:", tab_state, "DIRECT FOCUS:", direct_focus)
    ok("Tab from the menu toggle enters the first drawer link",
       tab_state["activeIsFirst"], str(tab_state))
    q.keyboard.press("Shift+Tab")
    shift_state=q.evaluate("""(() => {
      const nav=document.getElementById('mobileNav');
      const last=[...nav.querySelectorAll('a')].at(-1);
      return {activeIsLast:document.activeElement===last,activeHref:document.activeElement?.getAttribute('href')||'',
              probe:window.__navFocusProbe};
    })()""")
    ok("Shift+Tab wraps to the last drawer link", shift_state["activeIsLast"], str(shift_state))
    q.keyboard.press("Tab")
    tab_again=q.evaluate("""(() => {
      const nav=document.getElementById('mobileNav');
      const first=nav.querySelector('.mobile-nav-links a');
      return {activeIsFirst:document.activeElement===first,activeHref:document.activeElement?.getAttribute('href')||'',
              probe:window.__navFocusProbe};
    })()""")
    ok("Tab wraps to the first drawer link", tab_again["activeIsFirst"], str(tab_again))
    q.keyboard.press("Escape")
    ok("Escape closes the drawer and restores focus to its toggle",
       q.evaluate("!document.getElementById('mobileNav').classList.contains('open') && document.activeElement.id === 'menuToggle'"))
    bad=[]
    for href in links:
        if q.evaluate("!document.getElementById('mobileNav').classList.contains('open')"): q.tap("#menuToggle"); q.wait_for_timeout(400)
        q.tap(f"#mobileNav .mobile-nav-links a[href='{href}']")
        # Wait for the actual smooth scroll and drawer close; a fixed sleep made
        # longer mobile anchor jumps fail intermittently.
        q.wait_for_function(
            "href => { const drawer=document.getElementById('mobileNav'); const target=document.querySelector(href)||document.getElementById(href.slice(1)); if(!drawer||!target||drawer.classList.contains('open')) return false; const top=target.getBoundingClientRect().top; return top>-80&&top<500; }",
            arg=href, timeout=7000
        )
        t=q.evaluate(f"(()=>{{const e=document.querySelector('{href}')||document.getElementById('{href[1:]}');return e?e.getBoundingClientRect().top:null}})()")
        closed=q.evaluate("!document.getElementById('mobileNav').classList.contains('open')")
        if t is None or not(-80<t<500) or not closed: bad.append((href,t,closed))
    ok("Every drawer link scrolls to its section and closes the drawer", not bad, str(bad))
    ok("Mobile has no sideways scroll after navigation", q.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    ok("Mobile: no touch-only tilt or glow errors", not q.errs, str(q.errs[:2])); c.close()
    # --- no JavaScript ---
    c,q=page(java_script_enabled=False); q.goto(B); q.wait_for_timeout(500)
    vis=q.evaluate("(()=>{const v=id=>{const e=document.getElementById(id);return e&&e.offsetHeight>0};return [v('students'),v('parents'),v('teachers'),getComputedStyle(document.getElementById('splash')).display!=='none',getComputedStyle(document.querySelector('.hero h1')).opacity]})()")
    ok("Without JavaScript: all audience panels readable, splash hidden, hero visible", vis[0] and vis[1] and vis[2] and not vis[3] and vis[4]=="1", str(vis)); c.close()
    # --- reduced motion ---
    c,q=page(reduced_motion="reduce"); ready(q); q.evaluate("window.scrollTo(0,document.body.scrollHeight)"); q.wait_for_timeout(300)
    reduced=q.evaluate("""(()=>{
      const card=document.querySelector('.service-card');
      const button=document.querySelector('.button-primary');
      return {reveals:document.querySelectorAll('.reveal').length,
              cardTransition:getComputedStyle(card).transitionDuration,
              buttonTransition:getComputedStyle(button).transitionDuration,
              heroOpacity:getComputedStyle(document.querySelector('.hero h1')).opacity};
    })()""")
    ok("Reduced motion removes reveal effects and suppresses interaction transitions",
       reduced["reveals"]==0 and float(reduced["cardTransition"].replace("s",""))<0.001
       and float(reduced["buttonTransition"].replace("s",""))<0.001
       and reduced["heroOpacity"]=="1",str(reduced)); c.close()
w=max(len(r[0]) for r in R)
for n,c,d in R: print(("PASS " if c else "FAIL ")+n+(f"  [{d}]" if (d and not c) else ""))
passed=sum(c for _,c,_ in R)
print(f"\n{passed}/{len(R)} checks passed")
sys.exit(0 if passed==len(R) else 1)
