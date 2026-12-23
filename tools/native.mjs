// Prepara i progetti nativi: crea android/ e ios/ se mancano, poi applica orizzontale, schermo intero, vibrazione, icone e splash.
// npm run native:android   |   npm run native:ios   (serve Node 24 o superiore)
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
const which = process.argv[2]; if (!['android', 'ios'].includes(which)) { console.error('Uso: node tools/native.mjs android|ios'); process.exit(1); }
if (+process.versions.node.split('.')[0] < 24) { console.error(`Capacitor 9 richiede Node 24 o superiore (qui c'è ${process.version}). Installa la versione LTS da nodejs.org e riprova.`); process.exit(1); }
const sh = (c) => { console.log('> ' + c); execSync(c, { stdio: 'inherit' }); };
const edit = (f, fn) => { const a = fs.readFileSync(f, 'utf8'), b = fn(a); if (a !== b) { fs.writeFileSync(f, b); console.log('aggiornato', f); } };
if (!fs.existsSync(`node_modules/@capacitor/${which}`)) sh(`npm install @capacitor/${which}`);
if (!fs.existsSync('dist/index.html')) sh('npm run build'); if (!fs.existsSync(which)) sh(`npx cap add ${which}`);
const R = 'native-res';
if (which === 'android') {
  const M = 'android/app/src/main';
  edit(`${M}/AndroidManifest.xml`, (s) => { if (!s.includes('screenOrientation')) s = s.replace('android:launchMode="singleTask"', 'android:launchMode="singleTask"\n            android:screenOrientation="sensorLandscape"'); if (!s.includes('permission.VIBRATE')) s = s.replace('</manifest>', '    <uses-permission android:name="android.permission.VIBRATE" />\n</manifest>'); return s; });
  const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8')), J = `${M}/java/${cfg.appId.replaceAll('.', '/')}/MainActivity.java`;
  fs.writeFileSync(J, `package ${cfg.appId};

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        fullscreen();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) fullscreen();
    }

    /** Nasconde barra di stato e di navigazione: tornano con uno swipe dal bordo. */
    private void fullscreen() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
`);
  for (const d of fs.readdirSync(R)) if (d.startsWith('mipmap-')) for (const f of fs.readdirSync(path.join(R, d))) fs.copyFileSync(path.join(R, d, f), `${M}/res/${d}/${f}`);
  edit(`${M}/res/values/ic_launcher_background.xml`, (s) => s.replace(/#[0-9a-fA-F]{6}/, '#FFC93A'));
  for (const d of fs.readdirSync(`${M}/res`)) { const f = `${M}/res/${d}/splash.png`; if (fs.existsSync(f)) fs.copyFileSync(`${R}/splash.png`, f); }
} else {
  const A = 'ios/App/App';
  edit(`${A}/Info.plist`, (s) => {
    const land = '<array>\n\t\t<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>\n\t</array>';
    s = s.replace(/(<key>UISupportedInterfaceOrientations(?:~ipad)?<\/key>\s*)<array>[\s\S]*?<\/array>/g, (_, k) => k + land).replace(/(<key>UIViewControllerBasedStatusBarAppearance<\/key>\s*)<true\/>/, '$1<false/>');
    // 120 Hz sugli iPhone ProMotion: senza questa riga iOS tiene le app a 60
    if (!s.includes('CADisableMinimumFrameDurationOnPhone')) s = s.replace('</dict>\n</plist>', '\t<key>CADisableMinimumFrameDurationOnPhone</key>\n\t<true/>\n</dict>\n</plist>');
    return s.includes('UIStatusBarHidden') ? s : s.replace('</dict>\n</plist>', '\t<key>UIStatusBarHidden</key>\n\t<true/>\n</dict>\n</plist>');
  });
  fs.copyFileSync(`${R}/AppIcon-1024.png`, `${A}/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png`);
  const S = `${A}/Assets.xcassets/Splash.imageset`; for (const f of fs.readdirSync(S)) if (f.endsWith('.png')) fs.copyFileSync(`${R}/splash-2732.png`, path.join(S, f));
}
sh(`npx cap sync ${which}`); console.log(`\nFatto. Ora: npx cap open ${which}`);
