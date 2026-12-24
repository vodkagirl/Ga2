var System = Java.type("java.lang.System");
var PrintStream = Java.type("java.io.PrintStream");
var FileOutputStream = Java.type("java.io.FileOutputStream");

var traceOut = new PrintStream(new FileOutputStream("client_console.log", false), true);
System.setOut(traceOut);
System.setErr(traceOut);

var Thread = Java.type("java.lang.Thread");
var UncaughtExceptionHandler = Java.type("java.lang.Thread$UncaughtExceptionHandler");
Thread.setDefaultUncaughtExceptionHandler(new UncaughtExceptionHandler({
    uncaughtException: function(t, e) {
        traceOut.println("[UNCAUGHT-THREAD] " + t.getName());
        e.printStackTrace(traceOut);
        traceOut.flush();
    }
}));

var File = Java.type("java.io.File");
var URL = Java.type("java.net.URL");
var URLClassLoader = Java.type("java.net.URLClassLoader");
var ClassLoader = Java.type("java.lang.ClassLoader");

var sysLoader = ClassLoader.getSystemClassLoader();
var addUrl = URLClassLoader.class.getDeclaredMethod("addURL", URL.class);
addUrl.setAccessible(true);

var jars = [
    "lib/javassist.jar",
    "lib/g2core.pak",
    "lib/g2game.jar",
    "lib/g2ast.pak",
    "lib/jinput-2.0.7.jar",
    "lib/jna-5.13.0.jar",
    "lib/jutils-1.0.0.jar",
    "lib/lwjgl/lwjgl-3.3.3.jar",
    "lib/lwjgl/lwjgl-3.3.3-natives-windows.jar",
    "lib/lwjgl/lwjgl-glfw-3.3.3.jar",
    "lib/lwjgl/lwjgl-glfw-3.3.3-natives-windows.jar",
    "lib/lwjgl/lwjgl-opengl-3.3.3.jar",
    "lib/lwjgl/lwjgl-opengl-3.3.3-natives-windows.jar"
];
for (var i = 0; i < jars.length; i++) {
    var f = new File(jars[i]);
    if (f.exists()) addUrl.invoke(sysLoader, f.toURI().toURL());
}

var ClassPool = Java.type("javassist.ClassPool");
var LoaderClassPath = Java.type("javassist.LoaderClassPath");
var cp = new ClassPool(true);
cp.insertClassPath(new LoaderClassPath(sysLoader));

var ctResLib = cp.get("kotori.kwt.ResourceLibrary");
var mGetRes = ctResLib.getDeclaredMethod("getResource", [cp.get("java.lang.String")]);
mGetRes.insertBefore(
    "{ " +
    "  if ($1 != null && $1.startsWith(\"kwtdocs/lan/ep900_\")) { " +
    "    String[] _cands = new String[] { " +
    "      \"F:/Getz2/Extracted_Updates/kwtamped2/fwxga/\" + $1, " +
    "      \"F:/Getz2/Extracted_Updates/kwtamped2/xga/\" + $1, " +
    "      \"F:/Getz2/Extracted_Updates/kwtamped2/svga/\" + $1, " +
    "      \"F:/Getz2/Extracted_Updates/\" + $1 " +
    "    }; " +
    "    for (int _i = 0; _i < _cands.length; _i++) { " +
    "      java.io.File _f = new java.io.File(_cands[_i]); " +
    "      if (_f.isFile()) { " +
    "        java.lang.System.out.println(\"[EP900-KWT] hit=\" + _cands[_i]); " +
    "        return new kotori.io.FileResource(_f); " +
    "      } " +
    "    } " +
    "  } " +
    "}"
);
ctResLib.toClass();
ctResLib.defrost();

// 1. Null-safety minimal pada Resource (HARUS sebelum ComboResource)
var ctRes = cp.get("kotori.io.Resource");
ctRes.getDeclaredMethod("open", [cp.get("java.lang.String")]).insertBefore("if ($1 == null) return null;");
var mGetRes = ctRes.getDeclaredMethod("getResource", [cp.get("java.lang.String")]);
mGetRes.insertBefore("if ($1 == null || $1.length() == 0) return null;");
mGetRes.addCatch("{ return null; }", cp.get("java.lang.NullPointerException"));
ctRes.toClass(sysLoader, null);
ctRes.defrost();

// 2. Patch ComboResource (setelah Resource selesai di-load)
var CtNewMethod = Java.type("javassist.CtNewMethod");
var ctCombo = cp.get("kotori.io.ComboResource");
ctCombo.addMethod(CtNewMethod.make(
    "public kotori.io.Resource getResource(String path) {" +
    "  if (this.res != null) {" +
    "    for (int i = 0; i < this.res.length; i++) {" +
    "      if (this.res[i] != null) {" +
    "        kotori.io.Resource r = this.res[i].getResource(path);" +
    "        if (r != null) return r;" +
    "      }" +
    "    }" +
    "  }" +
    "  return super.getResource(path);" +
    "}",
    ctCombo
));
ctCombo.toClass(sysLoader, null);
ctCombo.defrost();

// 2b. Fallback path absolut "/" pada FileResource -> ResourceManager.getRoot()
var CtField = Java.type("javassist.CtField");
var ctFileRes = cp.get("kotori.io.FileResource");
ctFileRes.addField(CtField.make(
    "private static final java.lang.ThreadLocal _rootFallback = new java.lang.ThreadLocal();",
    ctFileRes
));
var frFallbackBody =
    "if ($_ == null && $1 != null && $1.startsWith(\"/\") && _rootFallback.get() == null) {" +
    "  _rootFallback.set(java.lang.Boolean.TRUE);" +
    "  try {" +
    "    kotori.io.Resource _r = kotori.util.ResourceManager.getRoot().getResource($1);" +
    "    if (_r != null) return _r;" +
    "  } finally {" +
    "    _rootFallback.remove();" +
    "  }" +
    "}";
try {
    var mFrGet = ctFileRes.getDeclaredMethod("getResource", [cp.get("java.lang.String")]);
    mFrGet.insertAfter(frFallbackBody);
} catch (eNotFound) {
    // Jika FileResource mewarisi getResource(String) dari Resource
    ctFileRes.addMethod(CtNewMethod.make(
        "public kotori.io.Resource getResource(String path) {" +
        "  kotori.io.Resource res = super.getResource(path);" +
        "  if (res == null && path != null && path.startsWith(\"/\") && _rootFallback.get() == null) {" +
        "    _rootFallback.set(java.lang.Boolean.TRUE);" +
        "    try {" +
        "      return kotori.util.ResourceManager.getRoot().getResource(path);" +
        "    } finally {" +
        "      _rootFallback.remove();" +
        "    }" +
        "  }" +
        "  return res;" +
        "}",
        ctFileRes
    ));
}
ctFileRes.toClass(sysLoader, null);
ctFileRes.defrost();

// 3. Null-safety ResourceManager
var ctRmCli = cp.get("kotori.util.ResourceManager");
var rmMethods = ctRmCli.getDeclaredMethods();
for (var rm = 0; rm < rmMethods.length; rm++) {
    if (rmMethods[rm].getName().equals("addResource")) {
        rmMethods[rm].insertBefore("if ($1 == null) return;");
    }
}
ctRmCli.toClass(sysLoader, null);
ctRmCli.defrost();

// 4. Null-guard SkinData
var ctSkin = cp.get("kotori.data.SkinData");
ctSkin.getDeclaredMethod("contentUpdate").insertBefore("{ if (this.ref == null && $2 != null) { this.ref = $2; } if (this.ref == null) { return; } }");
ctSkin.toClass(sysLoader, null);
ctSkin.defrost();

// 5. GameSetting, Mount Extracted_Updates, Lounge 15-16, & Inisialisasi EP900
var GS_FILE = new File("bin/lang/en/gs.gtz2").exists() ? "bin/lang/en/gs.gtz2" : "bin/gs2.kxr";
var ctGs = cp.get("ga2.setting.GameSetting");
var gsMethods = ctGs.getDeclaredMethods();
for (var g = 0; g < gsMethods.length; g++) {
    if (gsMethods[g].getName().equals("initSettingForMakePkg")) {
        gsMethods[g].insertBefore(
            "{ java.io.File updDir = new java.io.File(\"F:/Getz2/Extracted_Updates\"); " +
            "  if (updDir.exists()) { " +
			"    kotori.util.ResourceManager.addResource(new kotori.io.FileResource(updDir)); " +
            "    java.lang.System.out.println(\"[MOUNT] Extracted_Updates terpasang\"); " +
            "  } " +
			"  ga2.setting.GameSetting.setDefaultLanguage(\"en\"); " +
            "  ga2.setting.GameSetting gsObj = ga2.setting.GameSetting.readKxr(\"" + GS_FILE + "\"); " +
            "  gsObj.worldmapenabled = true; " +
            "  if (gsObj.eventitem != null && gsObj.eventitem.length <= 110) { " +
            "    gsObj.eventitem = (ga2.data.EventItem[]) java.util.Arrays.copyOf(gsObj.eventitem, 120); " +
            "  } " +
            "  if (gsObj.lounge != null) { " +
			"    java.lang.System.out.println(\"[LOUNGE-TYPE] \" + gsObj.lounge.getClass().getName() + \" len=\" + gsObj.lounge.length); " +
            "    if (gsObj.lounge.length < 17) { " +
            "      Object[] newLounge = new Object[17]; " +
			"      System.arraycopy(gsObj.lounge, 0, newLounge, 0, gsObj.lounge.length); " +
			"      gsObj.lounge = newLounge; " +
            "    } " +
            "    ga2.data.LoungeData gc = new ga2.data.LoungeData(); " +
            "    gc.stagemode = 3; gc.name = \"Game Center\"; " +
            "    gc.stage = new String[]{\"/stage/seasonal/gamecenter/stage.sd2\"}; " +
            "    gc.bgmid = \"gamecenter\"; gc.maxplayers = 100; " +
            "    gc.desc = \"#c#KGame Center#N mini-games and social lounge.\"; " +
            "    gsObj.lounge[15] = gc; " +
            "  } " +
			"  if (gsObj.npc != null) { " +
            "    int _maxNpc = 9150; " +
            "    if (gsObj.npc.length <= _maxNpc) { " +
            "      gsObj.npc = (ga2.data.NPCInfo[]) java.util.Arrays.copyOf(gsObj.npc, _maxNpc + 1); " +
            "    } " +
            "    ga2.data.NPCInfo _tpl = gsObj.getNPCInfo(500); " +
            "    if (_tpl == null) { " +
            "      for (int _k = 0; _k < 5000 && _k < gsObj.npc.length; _k++) { " +
            "        if (gsObj.npc[_k] != null) { _tpl = gsObj.npc[_k]; break; } " +
            "      } " +
            "    } " +
            "    if (_tpl != null) { " +
            "      int[] _ids = new int[]{ 9098, 9130, 9131, 9132, 9133 }; " +
            "      String[] _names = new String[]{ \"Racing Guide\", \"Fishing Shop\", \"Fish Gacha\", \"Fish Trap\", \"Fishing Workshop\" }; " +
            "      String[] _views = new String[]{ null, null, \"/special/lan_fishgacha/fishgacha_machine.scm\", null, null }; " +
            "      for (int _i = 0; _i < _ids.length; _i++) { " +
            "        if (gsObj.npc[_ids[_i]] != null) continue; " +
            "        ga2.data.NPCInfo _n = (ga2.data.NPCInfo) _tpl.clone(); " +
            "        _n.name = _names[_i]; " +
            "        _n.immortal = true; " +
            "        _n.keeppos = true; " +
            "        _n.talk = null; " +
            "        _n.talkbytes = null; " +
            "        if (_views[_i] != null) _n.specialview = _views[_i]; " +
            "        gsObj.npc[_ids[_i]] = _n; " +
            "      } " +
            "      java.lang.System.out.println(\"[NPC-INJECT] New City NPCs ready (npc.len=\" + gsObj.npc.length + \")\"); " +
            "    } " +
            "  } " +
            "  ga2.setting.GameSetting.set = gsObj; " +
            "  com.nr.LanConfig.getInstance().applyPayload(" +
			"	 \"fishing2.enabled=true\\n\" +" +
			"	 \"fishgacha.enabled=true\\n\" +" +
            "    \"ep900.kits=1:storm_conduit:16;2:rime_vault:10;3:ember_foundry:11\\n\" +" +
            "    \"ep900.content=cf0d2a8ceb3d3fcb\\n\" +" +
            "    \"ep900.build_profile=baseline-v1\\n\" +" +
            "    \"gamecenter.lounge=15\\n\" +" +
            "    \"expandablehub.enabled=true\\n\" +" +
            "    \"expandablehub.context_ready=true\\n\" +" +
            "    \"expandablehub.geometry_ready=true\\n\" +" +
            "    \"expandablehub.stage=/stage/seasonal/expandable_hub/stage.sd2\\n\" +" +
            "    \"expandablehub.lounge=16\\n\"); " +
            "  com.nr.Ep900ReadyClient.refreshKits(); " +
			"  com.nr.GameCenterFlags.applyFromLanConfig(); " +
			"  com.nr.Ep900SeasonFlags.applyFromLanConfig(); " +
			"  com.nr.Ep900RewardsFlags.applyFromLanConfig(); " +
			"  com.nr.Ep900TriggerFlags.applyFromLanConfig(); " +
			"  com.nr.ExileForgeFlags.applyFromLanConfig(); " +
			"  com.nr.Fishing2WorkshopFlags.applyFromLanConfig(); " +
			"  com.nr.OracleRaidFlags.update(true, 6, 0, null, 0xFFFF00, 0xFF0000, 600); " +
			"  com.nr.HubClientBoot.onConfig(); " +
			"  java.lang.System.out.println(\"[HUB-HOOK] hubDistrict=\" + ga2.hook.Hooks.hubDistrict); " +
			"  try { " +
			"    if (gsObj.lounge != null && gsObj.lounge.length > 16) { " +
			"      java.lang.System.out.println(\"[HUB-LOUNGE16] \" + String.valueOf(gsObj.lounge[16])); " +
			"    } else { " +
			"      java.lang.System.out.println(\"[HUB-LOUNGE16] none\"); " +
			"    } " +
			"    java.lang.System.out.println(\"[HUB-DEST] \" + String.valueOf(com.nr.HubContent.destination())); " +
			"  } catch (Throwable _ht) { " +
			"    java.lang.System.out.println(\"[HUB-ERR] \" + _ht.toString()); " +
			"  } " +
			"  java.lang.System.out.println(\"[LANPLAY-CLIENT] before=\" + gsObj.lanplayenabled); " +
			"  gsObj.lanplayenabled = false; " +
			"  java.lang.System.out.println(\"[EP900-CLIENT] isCapable=\" + com.nr.Ep900ReadyClient.isCapable()); " +
            "  return; }"
        );
    }
}


ctGs.toClass(sysLoader, null);
ctGs.defrost();

// Hook klik NPC New City langsung di LoungeStagePanel.charaClick
try {
    var ctLsp = cp.get("ga2.stage.ui.LoungeStagePanel");
    var mClick = ctLsp.getDeclaredMethod("charaClick", [
        cp.get("ga2.stage.PlayerViewModel"),
        cp.get("kotori.geom.Vector2D"),
        cp.get("boolean")
    ]);
    mClick.insertBefore(
        "{ " +
        "  if ($1 != null) { " +
        "    int _nid = $1.getNPCID(); " +
        "    if (_nid >= 0) { " +
        "      java.lang.System.out.println(\"[NPC-CLICK] id=\" + _nid); " +
        "    } " +
        "    if (_nid == 9130) { com.nr.Fishing2Client.openShop(); return; } " +
        "    if (_nid == 9131) { com.nr.FishGachaClient.open(); return; } " +
        "    if (_nid == 9132) { com.nr.Fishing2Client.openTrap(); return; } " +
        "    if (_nid == 9133) { com.nr.Fishing2WorkshopPanel.open(); return; } " +
        "  } " +
        "}"
    );
    ctLsp.toClass(sysLoader, null);
    ctLsp.defrost();
    java.lang.System.out.println("[HOOK] LoungeStagePanel.charaClick terpasang.");
} catch (e) {
    java.lang.System.out.println("[HOOK-ERR] LoungeStagePanel.charaClick: " + e);
}

try {
    var ctGD = cp.get("ga2.data.GuardianData");
    var mGetEp = ctGD.getDeclaredMethod("getEpisode", [cp.get("int")]);
    mGetEp.insertBefore(
        "{ int _idx = $1 & 1073741823; " +
        "  if ($1 < 0 || this.episode == null || _idx >= this.episode.length) return null; }"
    );
    ctGD.toClass(sysLoader, null);
    ctGD.defrost();
    java.lang.System.out.println("[PATCH] GuardianData.getEpisode bounds-check aktif.");
} catch (e) {
    java.lang.System.out.println("[PATCH-ERR] GuardianData.getEpisode: " + e);
}

try {
    var ctStage = cp.get("ga2.stage.Stage");
    var mSetEp = ctStage.getDeclaredMethod("setCurrentEpisode", [cp.get("int"), cp.get("boolean")]);
    mSetEp.insertBefore(
        "{ " +
        "  if ($1 == 900 && this.episodelist != null) { " +
        "    boolean _has900 = false; " +
        "    for (int _i = 0; _i < this.episodelist.length; _i++) { " +
        "      if (this.episodelist[_i] == 900) { _has900 = true; break; } " +
        "    } " +
        "    if (!_has900) { " +
        "      int[] _ne = new int[this.episodelist.length + 1]; " +
        "      System.arraycopy(this.episodelist, 0, _ne, 0, this.episodelist.length); " +
        "      _ne[this.episodelist.length] = 900; " +
        "      this.episodelist = _ne; " +
        "    } " +
        "  } " +
        "}"
    );
    ctStage.toClass(sysLoader, null);
    ctStage.defrost();
    java.lang.System.out.println("[PATCH] Stage.setCurrentEpisode(900) bypass aktif.");
} catch (e) {
    java.lang.System.out.println("[PATCH-ERR] Stage.setCurrentEpisode: " + e);
}


var htcClass = cp.get("com.nr.HubTravelClient");
var lcMethod = htcClass.getDeclaredMethod("loungeConnecting");
lcMethod.setBody("{ return; }");
htcClass.toClass();

var mainCls = java.lang.Class.forName("com.nr.GA2", true, sysLoader);
var StringArray = Java.type("java.lang.String[]");
var ObjectArray = Java.type("java.lang.Object[]");
var args = Java.to([
    "-clientlog",
    "-disver",
    "-kxrres",
    "-kxrgs",
    "-lang", "en",
    "-host", "127.0.0.1:9000",
    "-entrance", "0",
    "-id", "player1",
    "-password", "123"
], StringArray);

mainCls.getMethod("main", StringArray.class).invoke(null, Java.to([args], ObjectArray));