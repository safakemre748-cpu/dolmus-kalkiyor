using System;
using System.IO;
using System.Windows.Forms;
using System.Reflection;
using System.Drawing;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Dolmuş Şoförü")]
[assembly: AssemblyDescription("İstanbul sahil hattı")]
[assembly: AssemblyProduct("Dolmuş Şoförü")]
[assembly: AssemblyVersion("1.0.0.0")]

internal static class Program {
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    public static byte[] Data(string name) {
        using(Stream s = typeof(Program).Assembly.GetManifestResourceStream(name)) {
            if(s == null) throw new InvalidDataException(name);
            using(MemoryStream mem = new MemoryStream()){s.CopyTo(mem);return mem.ToArray();}
        }
    }
    static Assembly Load(object sender, ResolveEventArgs e){
        string name = new AssemblyName(e.Name).Name;
        if(name == "Microsoft.Web.WebView2.Core" || name == "Microsoft.Web.WebView2.WinForms")
            return Assembly.Load(Data(name + ".dll"));
        return null;
    }
    [STAThread]
    static void Main() {
        AppDomain.CurrentDomain.AssemblyResolve += Load;
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {Run();} catch(Exception e) { Report(e); }
    }
    public static void Report(Exception error) {
#if VERIFY
        File.WriteAllText("verify-error.txt",error.ToString()); Environment.ExitCode=1;
#else
        MessageBox.Show("Oyun penceresi açılamadı. Microsoft Edge WebView2 kurulu olmalı. DolmusManuel.html dosyasını tarayıcıda da açabilirsin.\n\n" + error.Message,"Dolmuş Şoförü",MessageBoxButtons.OK,MessageBoxIcon.Information);
#endif
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run(){
        Application.Run(new GameForm());
    }
}
internal sealed class GameForm:Form {
    readonly WebView2 view = new WebView2();
    bool full;
    Rectangle before;
    FormWindowState previous;
    const string Origin = "https://manuel.invalid/";
    public GameForm(){
        Text="Dolmuş Şoförü • Manuel";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;
        Size area=Screen.PrimaryScreen.WorkingArea.Size;
        ClientSize=new Size(Math.Min(1440,(int)(area.Width*.86)), Math.Min(840,(int)(area.Height*.85)));
        MinimumSize=new Size(720,450);
        BackColor=Color.FromArgb(3,23,36);
        view.DefaultBackgroundColor=BackColor;
        view.Dock=DockStyle.Fill; Controls.Add(view);
#if VERIFY
        ShowInTaskbar=false;Opacity=0;ClientSize=new Size(1280,720);
#endif
    }
    void Toggle(){
        if(full){
            WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.Sizable;
            Bounds=before;WindowState=previous;
        }else{
            previous=WindowState;before=WindowState==FormWindowState.Normal?Bounds:RestoreBounds;
            Rectangle bounds=Screen.FromControl(this).Bounds;
            WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=bounds;
        }
        full=!full;view.Focus();
    }
    protected override async void OnShown(EventArgs e){
        base.OnShown(e);
        try {
#if VERIFY
            string folder=Path.GetFullPath("verify-profile");
#else
            string folder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"DolmusManuelGame");
#endif
            string loader=Path.Combine(folder,"runtime-1.0.2903.40");
            Directory.CreateDirectory(loader);
            string file=Path.Combine(loader,"WebView2Loader.dll");
            byte[] bundled=Program.Data("WebView2Loader.dll");
            if(!File.Exists(file)||!System.Linq.Enumerable.SequenceEqual(File.ReadAllBytes(file),bundled))
                File.WriteAllBytes(file,bundled);
            CoreWebView2Environment.SetLoaderDllFolderPath(loader);
            var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(folder,"profile"),null);
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            var cfg=core.Settings;
            cfg.AreDefaultContextMenusEnabled=false;cfg.AreBrowserAcceleratorKeysEnabled=false;
            cfg.IsStatusBarEnabled=false;cfg.IsZoomControlEnabled=false;
            cfg.IsSwipeNavigationEnabled=false;
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(o,args)=>{
                bool app=args.Request.Uri==Origin;
                args.Response=env.CreateWebResourceResponse(new MemoryStream(app?Program.Data("DolmusManuel.html"):new byte[0]),app?200:404,app?"OK":"Not Found","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:;");
            };
            core.NavigationStarting+=(o,args)=>{if(args.Uri!=Origin)args.Cancel=true;};
            core.NewWindowRequested+=(o,args)=>{args.Handled=true;};
            core.WebMessageReceived+=(o,args)=>{if(args.Source==Origin && args.TryGetWebMessageAsString()=="fullscreen")Toggle();};
#if VERIFY
            core.NavigationCompleted += async (o,args)=>{
                try{
                    if(!args.IsSuccess)throw new Exception(args.WebErrorStatus.ToString());
                    await Task.Delay(2100);
                    File.WriteAllText("native-test.txt",await core.ExecuteScriptAsync("document.title+' / '+document.getElementById('start').textContent+' / '+document.getElementById('gl').width"));
                    await core.ExecuteScriptAsync("document.getElementById('play').click()");
                    await Task.Delay(1200);
                    using(var f=File.Create("win-garage.jpg"))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,f);
                    await core.ExecuteScriptAsync("document.getElementById('depart').click();window.sendKey=(code,up=false)=>window.dispatchEvent(new KeyboardEvent(up?'keyup':'keydown',{code}))");
                    await Task.Delay(1700);
                    using(var f=File.Create("win-front.jpg"))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,f);
                    await core.ExecuteScriptAsync("sendKey('KeyE')");
                    await Task.Delay(7600);
                    File.AppendAllText("native-test.txt",await core.ExecuteScriptAsync("document.getElementById('count').innerText+' / '+document.getElementById('tip').innerText"));
                    await core.ExecuteScriptAsync("sendKey('KeyE')");
                    await Task.Delay(1050);
                    await core.ExecuteScriptAsync("sendKey('ShiftLeft');sendKey('Digit1');sendKey('ShiftLeft',true)");
                    await Task.Delay(700);
                    File.AppendAllText("native-test.txt",await core.ExecuteScriptAsync("document.getElementById('current').textContent+' '+document.getElementById('note').innerText"));
                    await core.ExecuteScriptAsync("sendKey('ShiftLeft');sendKey('KeyT');sendKey('KeyW');sendKey('ShiftLeft',true)");
                    await Task.Delay(2340);
                    await core.ExecuteScriptAsync("sendKey('ShiftLeft');sendKey('Digit2');sendKey('ShiftLeft',true)");
                    await Task.Delay(1460);
                    File.AppendAllText("native-test.txt",await core.ExecuteScriptAsync("document.getElementById('dest').innerText+' '+document.getElementById('current').textContent+' / '+document.getElementById('velocity').textContent+' km/h'"));
                    using(var f=File.Create("win-road.jpg"))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,f);
                }catch(Exception ex){Program.Report(ex);}
                Close();
            };
#endif
            core.Navigate(Origin);view.Focus();
        }catch(Exception ex){Program.Report(ex);Close();}
    }
}
