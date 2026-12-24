(function() {
    var File = Java.type("java.io.File");
    var URL = Java.type("java.net.URL");
    var URLClassLoader = Java.type("java.net.URLClassLoader");
    var ClassLoader = Java.type("java.lang.ClassLoader");
    var JarFile = Java.type("java.util.jar.JarFile");

    var sysLoader = ClassLoader.getSystemClassLoader();
    var addUrl = URLClassLoader.class.getDeclaredMethod("addURL", URL.class);
    addUrl.setAccessible(true);

    addUrl.invoke(sysLoader, new File("lib/javassist.jar").toURI().toURL());
    addUrl.invoke(sysLoader, new File("lib/g2core.pak").toURI().toURL());
    addUrl.invoke(sysLoader, new File("lib/g2game.jar").toURI().toURL());
    addUrl.invoke(sysLoader, new File("lib/g2ast.pak").toURI().toURL());

    // Stub ga2.client.PackageManager (version = 66208)
    var baos = new (Java.type("java.io.ByteArrayOutputStream"))();
    var dos = new (Java.type("java.io.DataOutputStream"))(baos);
    function wUtf(s) { dos.writeByte(1); dos.writeUTF(s); }
    function wCls(i) { dos.writeByte(7); dos.writeShort(i); }
    function wNat(a, b) { dos.writeByte(12); dos.writeShort(a); dos.writeShort(b); }
    function wRef(a, b) { dos.writeByte(10); dos.writeShort(a); dos.writeShort(b); }

    dos.writeInt(0xCAFEBABE); dos.writeShort(0); dos.writeShort(52); dos.writeShort(14);
    wUtf("ga2/client/PackageManager"); wCls(1);
    wUtf("java/lang/Object"); wCls(3);
    wUtf("<init>"); wUtf("()V"); wNat(5, 6); wRef(4, 7);
    wUtf("getVersion"); wUtf("()I");
    wUtf("checkKxrVersion"); wUtf("()Z");
    wUtf("Code");

    dos.writeShort(0x0021); dos.writeShort(2); dos.writeShort(4);
    dos.writeShort(0); dos.writeShort(0); dos.writeShort(3);

    dos.writeShort(0x0001); dos.writeShort(5); dos.writeShort(6); dos.writeShort(1);
    dos.writeShort(13); dos.writeInt(17); dos.writeShort(1); dos.writeShort(1);
    dos.writeInt(5); dos.writeByte(0x2A); dos.writeByte(0xB7); dos.writeShort(8); dos.writeByte(0xB1);
    dos.writeShort(0); dos.writeShort(0);

    dos.writeShort(0x0009); dos.writeShort(9); dos.writeShort(10); dos.writeShort(1);
    dos.writeShort(13); dos.writeInt(21); dos.writeShort(2); dos.writeShort(0);
    dos.writeInt(9); dos.writeByte(0x04); dos.writeByte(0x10); dos.writeByte(16);
    dos.writeByte(0x78); dos.writeByte(0x11); dos.writeShort(672); dos.writeByte(0x60); dos.writeByte(0xAC);
    dos.writeShort(0); dos.writeShort(0);

    dos.writeShort(0x0009); dos.writeShort(11); dos.writeShort(12); dos.writeShort(1);
    dos.writeShort(13); dos.writeInt(14); dos.writeShort(1); dos.writeShort(0);
    dos.writeInt(2); dos.writeByte(0x04); dos.writeByte(0xAC);
    dos.writeShort(0); dos.writeShort(0);

    dos.writeShort(0); dos.flush();
    var pmBytes = baos.toByteArray();
    var defineClass = ClassLoader.class.getDeclaredMethod("defineClass", Java.type("java.lang.String").class, Java.type("byte[]").class, Java.type("int").class, Java.type("int").class);
    defineClass.setAccessible(true);
    defineClass.invoke(sysLoader, "ga2.client.PackageManager", pmBytes, 0, pmBytes.length);

    var libFiles = new File("lib").listFiles();
    if (libFiles != null) {
        for (var i = 0; i < libFiles.length; i++) {
            var n = libFiles[i].getName().toLowerCase();
            if (n.indexOf("g2") === 0 || (!n.endsWith(".jar") && !n.endsWith(".pak"))) continue;
            try { var jf = new JarFile(libFiles[i]); jf.close(); addUrl.invoke(sysLoader, libFiles[i].toURI().toURL()); } catch (e) {}
        }
    }
})();

var System = Java.type("java.lang.System");
System.setProperty("ga2.arch", "x64");
System.setProperty("ktpraf.file", "kgl2");

var File = Java.type("java.io.File");
var GA2_DRIVE = (function() {
    try {
        var cwd = String(new File(".").getCanonicalPath()).replace(/\\/g, "/");
        if (/^[A-Za-z]:\//.test(cwd)) return cwd.substring(0, 2);
    } catch (e) {}
    return new File("E:/Ga2VN").isDirectory() ? "E:" : "F:";
})();

new File("logs").mkdirs();
(function() {
    try {
        var fos = new (Java.type("java.io.FileOutputStream"))("logs/server_console.txt", false);
        var origOut = System.out;
        var TeeStream = Java.extend(Java.type("java.io.OutputStream"), {
            write: function(b, off, len) {
                if (typeof off === "undefined") { origOut.write(b); fos.write(b); }
                else { origOut.write(b, off, len); fos.write(b, off, len); }
            },
            flush: function() { origOut.flush(); fos.flush(); }
        });
        var tee = new (Java.type("java.io.PrintStream"))(new TeeStream(), true);
        System.setOut(tee);
        System.setErr(tee);
    } catch (e) {}
})();

function log(m) { System.out.println(m); System.out.flush(); }

var InetAddress = Java.type("java.net.InetAddress");
var InetSocketAddress = Java.type("java.net.InetSocketAddress");
var ServerSocket = Java.type("java.net.ServerSocket");
var Thread = Java.type("java.lang.Thread");
var Modifier = Java.type("java.lang.reflect.Modifier");
var ReflectArray = Java.type("java.lang.reflect.Array");
var Arrays = Java.type("java.util.Arrays");

var ClassPool = Java.type("javassist.ClassPool");
var cp = ClassPool.getDefault();
cp.appendClassPath("lib/g2core.pak");
cp.appendClassPath("lib/g2game.jar");

// 1. Headless WinConsole
var ctWinCon = cp.get("kotori.app.win32.WinConsole");
var clinit = ctWinCon.getClassInitializer();
if (clinit != null) clinit.setBody("{}");
var mDisp = ctWinCon.getDeclaredMethod("n_getDisplayMode");
mDisp.setModifiers(mDisp.getModifiers() & ~Modifier.NATIVE);
mDisp.setBody("{ return new kotori.app.DisplayMode(800, 600, 32, 60); }");
ctWinCon.toClass();

var ctRes = cp.get("kotori.io.Resource");
ctRes.getDeclaredMethod("open", [cp.get("java.lang.String")]).insertBefore("if ($1 == null) return null;");
ctRes.toClass();

var ctStageSrv = cp.get("ga2.stage.StageServer");
var mSetData = ctStageSrv.getDeclaredMethod("setData", [cp.get("java.lang.Object")]);
mSetData.insertBefore("{ java.lang.System.out.println(\"[STAGE-ENTER] \" + $1); }");
mSetData.addCatch(
    "{ java.lang.System.out.println(\"[STAGE-FALLBACK] \" + $1 + \" -> /stage/lounge/hiroba.sd2 (\" + $e + \")\"); " +
    "  $e.printStackTrace(java.lang.System.out); " +
    "  if (($1 instanceof String) && !\"/stage/lounge/hiroba.sd2\".equals($1.toString())) { " +
    "    $0.setData((java.lang.Object) \"/stage/lounge/hiroba.sd2\"); " +
    "  } return; }",
    cp.get("java.lang.Throwable")
);
ctStageSrv.toClass();

// Pastikan ep 900 selalu lolos cek episodelist di Stage.setCurrentEpisode(int, boolean)
var stageClass = cp.get("ga2.stage.Stage");
var mSetEp = stageClass.getDeclaredMethod("setCurrentEpisode", [
    cp.get("int"),
    cp.get("boolean")
]);
mSetEp.insertBefore(
    "{ " +
    "  if (($1 & 1073741823) == 900) { " +
    "    this.currentepisode = $1; " +
    "    this.currentepkind = -1; " +
    "    return; " +
    "  } " +
    "}"
);
stageClass.toClass();
stageClass.defrost();

var ctRunner = cp.get("ga2.stage.StageServerRunner");
var mGetUserObj = ctRunner.getDeclaredMethod("getUserObject", [cp.get("int"), cp.get("int")]);
mGetUserObj.insertAfter(
    "{ java.lang.System.out.println(\"[SYNC-TRACE] type=\" + $1 + \" eid=\" + $2 + " +
    "\" ch=\" + (this.ch != null) + " +
    "\" entry=\" + (this.ch != null ? this.ch.getEntry($2) : null) + " +
    "\" ret=\" + $_); }"
);
ctRunner.toClass();

var Console = Java.type("kotori.app.Console");
var t0 = System.currentTimeMillis();
var HeadlessConsole = Java.extend(Console, {
    getTimeMillis: function() { return System.currentTimeMillis() - t0; },
    getNanoTime: function() { return System.nanoTime(); },
    println: function(m) { log("[KOTORI] " + m); },
    print: function(m) { System.out.print(m); System.out.flush(); }
});
var cInst = new HeadlessConsole();
var cFields = Console.class.getDeclaredFields();
for (var i = 0; i < cFields.length; i++) {
    if (cFields[i].getType().equals(Console.class)) {
        cFields[i].setAccessible(true);
        cFields[i].set(null, cInst);
        break;
    }
}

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
ctCombo.toClass();

// 2. Mount Native Arsip .gtz2 (Prioritas Utama) + Extracted_Updates (Fallback Seasonal/EP900)
var Externalizer = Java.type("kotori.io.Externalizer");
var AmpedExternalizer = Java.type("ga2.data.AmpedExternalizer");
var Resource = Java.type("kotori.io.Resource");
var FileResource = Java.type("kotori.io.FileResource");
var KxrFile = Java.type("kotori.io.KxrFile");
var KxrResource = Java.type("kotori.io.KxrResource");
var PackageUpdater = Java.type("ga2.client.PackageUpdater");
var G2PackRuntime = Java.type("com.nr.G2PackRuntime");
var ResourceManager = Java.type("kotori.util.ResourceManager");

Externalizer.setDefault(AmpedExternalizer.getExternalizer());
G2PackRuntime.enableClient();
var packDirField = G2PackRuntime.class.getDeclaredField("packDir");
packDirField.setAccessible(true);
packDirField.set(null, new File("bin"));

var ordered = [];
var allPacks = [
    { path: "bin/1.gtz2", raw: "aoao" },
    { path: "bin/2.gtz2", raw: "aoao" },
    { path: "bin/3.gtz2", raw: "aoao" },
    { path: "bin/4.gtz2", raw: "aoao" },
    { path: "bin/lang/en/5.gtz2", key: "5.kxr" },
    { path: "bin/lang/en/gs.gtz2", key: "gs.kxr" },
    { path: "bin/fs.gtz2", raw: "aoao" }
];
for (var p = 0; p < allPacks.length; p++) {
    var f = new File(allPacks[p].path);
    if (!f.exists()) continue;
    try {
        var pw = allPacks[p].raw ? allPacks[p].raw : PackageUpdater.getPW(allPacks[p].key);
        var kxr = KxrFile.open(f.getPath().replace(/\\/g, "/"), pw, "r");
        var root = kxr.getRoot();
        if (root != null) {
            ordered.push(new KxrResource(root));
            log("[MOUNT] OK: " + allPacks[p].path);
        }
    } catch (e) {
        log("[MOUNT-SKIP] " + allPacks[p].path + ": " + e);
    }
}
if (new File("bin/lang/en").exists()) ordered.push(Resource.open("bin/lang/en"));
ordered.push(Resource.open("."));

// Fallback resmi FileResource untuk aset seasonal/EP900 yang tidak ada di .gtz2
var updDir = new File(GA2_DRIVE + "/Getz2/Extracted_Updates");
if (updDir.isDirectory()) {
    ordered.push(new FileResource(updDir));
    log("[MOUNT] Fallback seasonal/EP900 OK: " + updDir.getPath());
}

var r0 = Resource.r0;
for (var j = 0; j < ordered.length && j < r0.length; j++) r0[j] = ordered[j];
for (var m = 0; m < ordered.length; m++) ResourceManager.addResource(ordered[m]);

// 3. GameSetting (Perluas eventitem ke 120 slot & lounge ke 17 slot dengan Arrays.copyOf)
var GameSetting = Java.type("ga2.setting.GameSetting");
var SettingPatchGate = Java.type("com.nr.SettingPatchGate");
var LoungeData = Java.type("ga2.data.LoungeData");
var gsPath = new File("bin/lang/en/gs.gtz2").exists() ? "bin/lang/en/gs.gtz2" : "bin/gs2.kxr";
GameSetting.setDefaultLanguage("en");
var gs = GameSetting.readKxr(gsPath);
gs.version = 66208;
gs.charset = "UTF-8";
gs.setLanguage("en");
gs.guardmissionenabled = true;
gs.lindamissionenabled = true;
gs.newstoryepisodeenabled = true;
gs.newstoryepisode2enabled = true;
gs.worldmapenabled = true;

if (gs.eventitem != null && gs.eventitem.length < 120) {
    gs.eventitem = Arrays.copyOf(gs.eventitem, 120);
    log("[INIT] eventitem diperluas menjadi 120 slot.");
}

if (gs.lounge != null && gs.lounge.length < 17) {
    gs.lounge = Arrays.copyOf(gs.lounge, 17);

    var gc = new LoungeData();
    gc.stagemode = 3;
    gc.name = "Game Center";
    gc.stage = Java.to(["/stage/seasonal/gamecenter/stage.sd2"], "java.lang.String[]");
    gc.bgmid = "gamecenter";
    gc.maxplayers = 100;
    gc.desc = "#c#KGame Center#N mini-games and social lounge.";
    gs.lounge[15] = gc;

    var nc = new LoungeData();
    nc.stagemode = 3;
    nc.name = "New City";
    nc.stage = Java.to(["/stage/seasonal/expandable_hub/stage.sd2"], "java.lang.String[]");
    nc.bgmid = "newcity";
    nc.maxplayers = 100;
    nc.desc = "#c#KNew City#N puts GAT, the park and Megaforce#/in one place. Use Travel to hop between them!";
    gs.lounge[16] = nc;

    log("[INIT] Lounge 15 (Game Center) & 16 (New City) terdaftar.");
}

G2PackRuntime.onGameSetting(gs);
SettingPatchGate.register();
SettingPatchGate.applyAll(gs);

// Inject NPC New City yang tidak ada di gs.gtz2 (len=9011)
(function injectHubNpcs(g) {
    if (g == null || g.npc == null) return;
    var Arrays = Java.type("java.util.Arrays");
    var maxId = 9150;
    if (g.npc.length <= maxId) {
        g.npc = Arrays.copyOf(g.npc, maxId + 1);
    }

    // Pakai NPC lounge bawaan (500) sebagai template aman
    var tpl = g.getNPCInfo(500);
    if (tpl == null) {
        for (var k = 0; k < 5000 && k < g.npc.length; k++) {
            if (g.npc[k] != null) { tpl = g.npc[k]; break; }
        }
    }
    if (tpl == null) return;

    var specs = [
        { id: 9098, name: "Racing Guide" },
        { id: 9130, name: "Fishing Shop" },
        { id: 9131, name: "Fish Gacha", specialview: "/special/lan_fishgacha/fishgacha_machine.scm" },
        { id: 9132, name: "Fish Trap" },
        { id: 9133, name: "Fishing Workshop" }
    ];

    for (var i = 0; i < specs.length; i++) {
        var s = specs[i];
        if (g.npc[s.id] != null) continue;
        var n = tpl.clone();
        n.name = s.name;
        n.immortal = true;
        n.keeppos = true;
        n.talk = null;
        n.talkbytes = null;
        if (s.specialview) n.specialview = s.specialview;
        g.npc[s.id] = n;
    }
    java.lang.System.out.println("[NPC-INJECT] New City NPCs ready (npc.len=" + g.npc.length + ")");
})(gs);

if (ordered.length > 0) {
    try {
        var lf = GameSetting.class.getDeclaredField("localres");
        lf.setAccessible(true);
        lf.set(gs, ordered[0]);
    } catch (ignore) {}
}

var gsFields = GameSetting.class.getDeclaredFields();
for (var i = 0; i < gsFields.length; i++) {
    if (Modifier.isStatic(gsFields[i].getModifiers()) && gsFields[i].getType().equals(GameSetting.class)) {
        gsFields[i].setAccessible(true);
        if (gsFields[i].get(null) == null) gsFields[i].set(null, gs);
    }
}
log("[INIT] GameSetting siap (" + gsPath + ").");

var gs = Java.type("ga2.setting.GameSetting").getSetting();
log("[LANPLAY-SERVER] before=" + gs.lanplayenabled);
gs.lanplayenabled = false;
log("[LANPLAY-SERVER] after=" + gs.lanplayenabled);

// 4. Konfigurasi EP900 + Game Center + New City
var lanCfgText =
	"fishing2.enabled=true\n" +
    "fishgacha.enabled=true\n" +
    "ep900.kits=1:storm_conduit:16;2:rime_vault:10;3:ember_foundry:11\n" +
    "ep900.content=cf0d2a8ceb3d3fcb\n" +
    "ep900.build_profile=baseline-v1\n" +
    "gamecenter.lounge=15\n" +
	"exileforge.enabled=true\n" +
    "expandablehub.enabled=true\n" +
    "expandablehub.context_ready=true\n" +
    "expandablehub.geometry_ready=true\n" +
    "expandablehub.stage=/stage/seasonal/expandable_hub/stage.sd2\n" +
    "expandablehub.lounge=16\n";

try {
    var LanConfig = Java.type("com.nr.LanConfig");
    LanConfig.getInstance().applyPayload(lanCfgText);
	Java.type("com.nr.Fishing2Flags").applyFromLanConfig();
    Java.type("com.nr.Fishing2MarketFlags").applyFromLanConfig();
    Java.type("com.nr.Fishing2DerbyFlags").applyFromLanConfig();
    Java.type("com.nr.GameCenterFlags").applyFromLanConfig();
	Java.type("com.nr.Ep900SeasonFlags").applyFromLanConfig();
	Java.type("com.nr.Ep900RewardsFlags").applyFromLanConfig();
	Java.type("com.nr.Ep900TriggerFlags").applyFromLanConfig();
	Java.type("com.nr.ExileForgeFlags").applyFromLanConfig();
	Java.type("com.nr.OracleRaidFlags").update(true, 6, 0, null, 0xFFFF00, 0xFF0000, 600);
	Java.type("com.nr.Fishing2WorkshopFlags").applyFromLanConfig();
    Java.type("com.nr.HubWeatherFlags").applyFromLanConfig();
    log("[EP900-SRV] LanConfig aktif (EP900 + Game Center + New City)");
} catch (e) {
    log("[EP900-SRV] Gagal pasang LanConfig: " + e);
}

// Daftarkan semua *Rpc.registerCommands() yang tersedia di lib/g2core.pak
(function registerAllRpcs() {
    var rpcs = [
        "com.nr.AbgQueueRpc",
        "com.nr.AwakenRemoveRpc",
        "com.nr.BattlePassRpc",
        "com.nr.BossContractsShopRpc",
        "com.nr.CapsuleRpc",
        "com.nr.CoinPusherRpc",
        "com.nr.Ep900SeasonRpc",
        "com.nr.ExchangeRpc",
        "com.nr.ExileForgeRpc",
        "com.nr.FishGachaRpc",
        "com.nr.Fishing2Rpc",
        "com.nr.GameCenterRpc",
        "com.nr.GardenRpc",
        "com.nr.HallOfFameRpc",
        "com.nr.HalloweenDailyRpc",
        "com.nr.HalloweenRpc",
        "com.nr.HideSeekRpc",
        "com.nr.HubWeatherRpc",
        "com.nr.LanConfigRpc",
        "com.nr.MiniGameRpc",
        "com.nr.PandoraRpc",
        "com.nr.PetRpc",
        "com.nr.RacingEntryRpc",
        "com.nr.Slot777Rpc",
        "com.nr.SurvivorsMetaRpc",
        "com.nr.TableGamesRpc",
        "com.nr.VoiceRpc",
        "com.nr.WantedBoardRpc",
		"com.nr.Ep900BuildWire",
        "com.nr.Ep900SeasonRpc",
        "com.nr.Ep900StatsWire",
        "com.nr.Ep900TreeWire",
    ];
    var ok = 0, skip = 0;
    for (var i = 0; i < rpcs.length; i++) {
        try {
            var cls = java.lang.Class.forName(rpcs[i]);
            var m = cls.getMethod("registerCommands");
            m.invoke(null);
            ok++;
        } catch (e) {
            skip++;
        }
    }
    log("[RPC-ALL] registered=" + ok + " skipped=" + skip);
})();

// Hook ChannelCommandHandler.handleCommand untuk membalas CMD_FCSHOP (91463)
try {
    var cpSrv = Packages.javassist.ClassPool.getDefault();
    var ctCch = cpSrv.get("ga2.server.ChannelCommandHandler");
    var mHandle = ctCch.getDeclaredMethod("handleCommand", [
        cpSrv.get("kotori.net.Terminal"),
        cpSrv.get("boolean"),
        cpSrv.get("int"),
        cpSrv.get("java.lang.Object"),
        cpSrv.get("java.lang.Object[]")
    ]);
    mHandle.insertBefore(
        "{ " +
        "  if ($3 == 91409 && $4 != null && String.valueOf($4).startsWith(\"T,\")) { " +
        "    if ($5 != null && $5.length > 0) { " +
        "      $5[0] = \"T,0\"; " +
        "    } " +
        "    java.lang.System.out.println(\"[EP900-RPC] reply 91409 -> T,0\"); " +
        "    return 0; " +
        "  } " +
		"  if ($3 == 91400 || $3 == 91401 || $3 == 91402 || $3 == 91405 || $3 == 91409 || $3 == 91540 || $3 == 91541) { " +
        "    String _epArg = ($4 instanceof byte[]) " +
        "      ? (\"byte[\" + ((byte[])$4).length + \"]\") " +
        "      : String.valueOf($4); " +
        "    String _epName = ($3 == 91400) ? \"build_status\" " +
        "      : ($3 == 91401) ? \"build_mutate\" " +
        "      : ($3 == 91402) ? \"run_action\" " +
        "      : ($3 == 91405) ? \"tree\" " +
        "      : ($3 == 91409) ? \"stats\" " +
        "      : ($3 == 91540) ? \"season_get\" : \"season_claim\"; " +
        "    java.lang.System.out.println(\"[EP900-RPC] cmd=\" + $3 + \" (\" + _epName + \") arg=\" + _epArg); " +
        "  } else if ($3 >= 91000) { " +
        "    java.lang.System.out.println(\"[SRV-RPC] cmd=\" + $3 + \" arg=\" + String.valueOf($4)); " +
        "  } " +
        "  if ($3 == 91463) { " +
        "    com.nr.Fishing2Wire$ShopRow[] _rows = new com.nr.Fishing2Wire$ShopRow[] { " +
        "      new com.nr.Fishing2Wire$ShopRow(0, \"bait\", 0, 1, 10, 100L, 0, 0L, 99, 99, \"Test Bait x10\", \"Test Bait x10\") " +
        "    }; " +
        "    com.nr.Fishing2Wire$Shop _shop = new com.nr.Fishing2Wire$Shop(\"ok\", 50000L, 1000L, 500L, 10, _rows); " +
        "    if ($5 != null && $5.length > 0) { " +
        "      $5[0] = com.nr.Fishing2Wire.encodeShop(_shop); " +
        "    } " +
        "    java.lang.System.out.println(\"[SRV-FCSHOP] reply sent\"); " +
        "    return 0; " +
        "  } " +
		"}"
    );
    ctCch.toClass();
    ctCch.defrost();
    log("[HOOK] ChannelCommandHandler.handleCommand terpasang.");
} catch (e) {
    log("[HOOK-ERR] ChannelCommandHandler: " + e);
}

function buildTestFcShop() {
    var Shop = Java.type("com.nr.Fishing2Wire$Shop");
    var ShopRow = Java.type("com.nr.Fishing2Wire$ShopRow");
    var Wire = Java.type("com.nr.Fishing2Wire");

    // 1 baris tes dulu (empty rows [] juga valid jika hanya ingin panel & saldo muncul)
    var rows = Java.to([
        new ShopRow(0, "bait", 0, 1, 10, 100, 0, 0, 99, 99, "Test Bait x10", "Test Bait x10")
    ], "com.nr.Fishing2Wire$ShopRow[]");

    var shop = new Shop("ok", 50000, 1000, 500, 10, rows);
    return Wire.encodeShop(shop);
}


// 5. Filesystem DB & ChannelServerProcess (127.0.0.1:9000)
var ServerSetting = Java.type("ga2.server.data.ServerSetting");
var DatabaseSetting = Java.type("ga2.server.data.DatabaseSetting");
var MergeDatabaseSetting = Java.type("ga2.server.data.MergeDatabaseSetting");
var ChannelServerInfo = Java.type("ga2.server.data.ChannelServerInfo");
var ChannelInfo = Java.type("ga2.data.net.ChannelInfo");
var FluidSetting = Java.type("ga2.setting.FluidSetting");

var dbDirs = ["local_db", "local_db/user", "local_db/skin", "local_db/guild", "local_db/rank", "local_db/log", "local_db/setting", "local_db/myroom", "local_db/mergedb_0"];
for (var d = 0; d < dbDirs.length; d++) new File(dbDirs[d]).mkdirs();

function makeFsDb(subPath, portOffset) {
    var db = new DatabaseSetting();
    db.type = DatabaseSetting.TYPE_FILESYSTEM;
    db.host = "127.0.0.1";
    db.port = portOffset;
    db.path = subPath;
    db.etcdbpath = subPath;
    db.userdbpath = Java.to([subPath], "java.lang.String[]");
    db.keepconnections = 1;
    db.maxconnections = 4;
    return db;
}

var mdb = MergeDatabaseSetting.class.newInstance();
mdb.userdb = Java.to([makeFsDb("local_db/mergedb_0/user", 108)], "ga2.server.data.DatabaseSetting[]");
mdb.guilddb = makeFsDb("local_db/mergedb_0/guild", 109);
mdb.skindb = Java.to([makeFsDb("local_db/mergedb_0/skin", 110)], "ga2.server.data.DatabaseSetting[]");
mdb.logfolder = "local_db/mergedb_0/log";
["user", "guild", "skin", "log"].forEach(function(s) { new File("local_db/mergedb_0/" + s).mkdirs(); });

var sset = new ServerSetting();
sset.portbase = 9000;
sset.udpport = 9001;
sset.adminmasterport = 9090;
sset.adminslaveport = 9091;
sset.maxplayers = 100;
sset.userautomake = true;
sset.lanserver = true;
sset.tcpstageserver = true;
sset.disable_broadcast = true;
sset.logbase = "logs";
sset.userdb = Java.to([makeFsDb("local_db/user", 101)], "ga2.server.data.DatabaseSetting[]");
sset.skindb = Java.to([makeFsDb("local_db/skin", 102)], "ga2.server.data.DatabaseSetting[]");
sset.guilddb = makeFsDb("local_db/guild", 103);
sset.rankingdb = makeFsDb("local_db/rank", 104);
sset.logdb = makeFsDb("local_db/log", 105);
sset.settingdb = makeFsDb("local_db/setting", 106);
sset.myroompicdb = makeFsDb("local_db/myroom", 107);
sset.mergedb = Java.to([mdb], "ga2.server.data.MergeDatabaseSetting[]");

var autoPort = 120;
var ssFields = ServerSetting.class.getDeclaredFields();
for (var i = 0; i < ssFields.length; i++) {
    ssFields[i].setAccessible(true);
    if (ssFields[i].get(sset) == null) {
        var ft = ssFields[i].getType();
        var fn = ssFields[i].getName();
        if (ft.equals(DatabaseSetting.class)) {
            new File("local_db/" + fn).mkdirs();
            ssFields[i].set(sset, makeFsDb("local_db/" + fn, autoPort++));
        } else if (ft.equals(Java.type("ga2.server.data.DatabaseSetting[]").class)) {
            new File("local_db/" + fn).mkdirs();
            ssFields[i].set(sset, Java.to([makeFsDb("local_db/" + fn, autoPort++)], "ga2.server.data.DatabaseSetting[]"));
        }
    }
}

var hostIp = "127.0.0.1";
var chInfo = new ChannelInfo();
chInfo.chid = 1; chInfo.chidx = 0; chInfo.chgroup = 0;
chInfo.chname = "GA2VN Pure Getz2";
chInfo.addr = new InetSocketAddress(hostIp, 9000);
chInfo.udpaddr = new InetSocketAddress(hostIp, 9001);
chInfo.chrate = 100; chInfo.enabled = true;
chInfo.automatch_enable = true; chInfo.guildbattle_enable = true;

var csInfo = new ChannelServerInfo();
csInfo.localaddr = hostIp; csInfo.globaladdr = hostIp;
csInfo.broadcastaddr = "127.255.255.255"; csInfo.servergroup = 0;
csInfo.ch = Java.to([chInfo], "ga2.data.net.ChannelInfo[]");
var csArr = Java.to([csInfo], "ga2.server.data.ChannelServerInfo[]");
sset.ch = csArr;
var chaeField = ServerSetting.class.getDeclaredField("chae");
chaeField.setAccessible(true);
chaeField.set(sset, csArr);
ServerSetting.setSetting(sset);

function startDummyDb(label, portNum) {
    var t = new Thread(function() {
        try {
            var ss = new ServerSocket(portNum, 16, InetAddress.getByName("127.0.0.1"));
            while (true) {
                var s = ss.accept();
                var r = new Thread(function() {
                    try { var is = s.getInputStream(); var b = Java.to(new Array(1024), "byte[]"); while (is.read(b) !== -1) {} } catch (e) {}
                });
                r.setDaemon(true); r.start();
            }
        } catch (e) {}
    }, "Dummy-" + label);
    t.setDaemon(true); t.start();
}
startDummyDb("LOG-DB", 9105);
startDummyDb("SETTING-DB", 9106);

var fset = FluidSetting.getSetting();
if (fset == null) {
    fset = new FluidSetting();
    var fsFields = FluidSetting.class.getDeclaredFields();
    for (var i = 0; i < fsFields.length; i++) {
        fsFields[i].setAccessible(true);
        if (!Modifier.isStatic(fsFields[i].getModifiers()) && fsFields[i].get(fset) == null) {
            var ft = fsFields[i].getType();
            if (ft.isArray()) fsFields[i].set(fset, ReflectArray.newInstance(ft.getComponentType(), 0));
            else if (!ft.isPrimitive()) { try { fsFields[i].set(fset, ft.newInstance()); } catch (e) {} }
        }
    }
    for (var s = 0; s < fsFields.length; s++) {
        if (Modifier.isStatic(fsFields[s].getModifiers()) && fsFields[s].getType() == FluidSetting.class) {
            fsFields[s].setAccessible(true); fsFields[s].set(null, fset);
        }
    }
}

var ChannelServerProcess = Java.type("ga2.server.ChannelServerProcess");
var csp = new ChannelServerProcess();
var myaddrField = ChannelServerProcess.class.getDeclaredField("myaddr");
myaddrField.setAccessible(true); myaddrField.set(null, InetAddress.getByName(hostIp));
var csiField = ChannelServerProcess.class.getDeclaredField("csi");
csiField.setAccessible(true); csiField.set(csp, csInfo);

var cspFields = ChannelServerProcess.class.getDeclaredFields();
for (var i = 0; i < cspFields.length; i++) {
    var f = cspFields[i]; f.setAccessible(true);
    if (Modifier.isStatic(f.getModifiers())) {
        if (f.getType().equals(ChannelServerProcess.class) && f.get(null) == null) f.set(null, csp);
        else if (f.getType().equals(ChannelServerInfo.class) && f.get(null) == null) f.set(null, csInfo);
    }
}

var ResourceManager = Java.type("kotori.util.ResourceManager");
var FileResource = Java.type("kotori.io.FileResource");
if (updDir.isDirectory()) {
   var updRes = new FileResource(updDir);
	log("[RM-DIRECT] updRes.getResource = " + updRes.getResource("/stage/seasonal/gamecenter/stage.sd2"));
	ResourceManager.addResource(updRes);
	log("[RM-CHECK] gamecenter = " + ResourceManager.getResource("/stage/seasonal/gamecenter/stage.sd2"));
	log("[RM-CHECK] expandable_hub = " + ResourceManager.getResource("/stage/seasonal/expandable_hub/stage.sd2"));
}

try {
    var ctUGD = cp.get("ga2.data.UserGuardianData");
    var mHasEp = ctUGD.getDeclaredMethod("hasEpisode", [cp.get("int")]);
    mHasEp.insertBefore(
        "{ int _ep = $1 & 1073741823; if (_ep == 900 || _ep == 241) return true; }"
    );
    ctUGD.toClass();
    ctUGD.defrost();
    log("[PATCH] UserGuardianData.hasEpisode(900/241) bypass aktif.");
} catch (e) {
    log("[PATCH-ERR] UserGuardianData.hasEpisode: " + e);
}
csp.initLanPlay();
log("[SERVER] Pure 1-4.gtz2 Server aktif di " + hostIp + ":9000!");