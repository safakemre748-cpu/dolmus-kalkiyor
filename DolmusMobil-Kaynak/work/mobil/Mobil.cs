using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using QRCoder;

internal static class Assets {
    public static byte[] Read(string name){
        using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var buffer=new MemoryStream()){input.CopyTo(buffer);return buffer.ToArray();}
    }
    public static byte[] Game=Read("DolmusMobil.html");
}
internal sealed class GameServer : IDisposable {
    private readonly TcpListener listener;
    private readonly string route="/"+Guid.NewGuid().ToString("N")+"/";
    private volatile bool stopped;
    private int active;
    public readonly string Url;
    public GameServer(IPAddress ip){
        listener=new TcpListener(ip,ip.Equals(IPAddress.Loopback)?0:48731);
        try{listener.Start(8);} catch(SocketException){listener=new TcpListener(ip,0);listener.Start(8);}
        Url="http://"+listener.LocalEndpoint+route;
        new Thread(Accept){IsBackground=true}.Start();
    }
    private void Accept(){
        while(!stopped){
            try{
                TcpClient socket=listener.AcceptTcpClient();
                if(Interlocked.Increment(ref active)>8){Interlocked.Decrement(ref active);socket.Close();continue;}
                ThreadPool.QueueUserWorkItem(Serve,socket);
            }catch(SocketException){if(!stopped)Thread.Sleep(80);}
            catch(ObjectDisposedException){break;}
        }
    }
    private void Serve(object state){
        try{
            using(var socket=(TcpClient)state){
                socket.ReceiveTimeout=4000;socket.SendTimeout=12000;
                using(var stream=socket.GetStream()){
                    var header=new byte[8192];int used=0;
                    while(used<header.Length){
                        int n=stream.Read(header,used,header.Length-used);
                        if(n==0||stopped)return;
                        used+=n;
                        if(Encoding.ASCII.GetString(header,0,used).Contains("\r\n\r\n"))break;
                    }
                    var request=Encoding.ASCII.GetString(header,0,used).Split('\n')[0].TrimEnd('\r');
                    bool valid=request=="GET "+route+" HTTP/1.1"||request=="GET "+route+" HTTP/1.0";
                    byte[] body=valid?Assets.Game:new byte[0];
                    string status=valid?"200 OK":"404 Not Found";
                    byte[] response=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+"\r\nContent-Type: text/html; charset=utf-8\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\nContent-Length: "+body.Length+"\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
                    stream.Write(response,0,response.Length);
                    if(valid&&!stopped)stream.Write(body,0,body.Length);
                }
            }
        }catch(IOException){}catch(SocketException){}catch(ObjectDisposedException){}
        finally{Interlocked.Decrement(ref active);}
    }
    public void Dispose(){stopped=true;listener.Stop();}
}
internal sealed class Address {
    public IPAddress IP;
    public string Name;
    public int Rank;
    public override string ToString(){return Name+"   ·   "+IP;}
    public static IEnumerable<Address> All(){
        foreach(var n in NetworkInterface.GetAllNetworkInterfaces()){
            if(n.OperationalStatus!=OperationalStatus.Up||n.NetworkInterfaceType==NetworkInterfaceType.Loopback||n.NetworkInterfaceType==NetworkInterfaceType.Tunnel)continue;
            var prop=n.GetIPProperties();
            int rank=prop.GatewayAddresses.Any(g=>g.Address.AddressFamily==AddressFamily.InterNetwork)?8:0;
            if(n.NetworkInterfaceType==NetworkInterfaceType.Wireless80211)rank+=4;
            if(n.NetworkInterfaceType==NetworkInterfaceType.Ethernet)rank+=2;
            foreach(var a in prop.UnicastAddresses){
                if(a.Address.AddressFamily!=AddressFamily.InterNetwork)continue;
                var b=a.Address.GetAddressBytes();
                if(b[0]==10||(b[0]==192&&b[1]==168)||(b[0]==172&&b[1]>=16&&b[1]<32))
                    yield return new Address{IP=a.Address,Name=n.Name,Rank=rank};
            }
        }
    }
}
internal sealed class Window:Form {
    readonly Color amber=Color.FromArgb(255,196,61),ink=Color.FromArgb(14,27,37),gray=Color.FromArgb(188,205,219);
    readonly PictureBox code=new PictureBox();
    readonly ComboBox network=new ComboBox();
    readonly Button copy=new Button();
    Label status,empty;
    GameServer server;
    Label Line(string t,int x,int y,int w,int h,float size,bool bold,Color color){
        var l=new Label{Bounds=new Rectangle(x,y,w,h),Text=t,ForeColor=color,Font=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel),BackColor=Color.Transparent};
        Controls.Add(l);return l;
    }
    void ButtonStyle(Button b,string title,int x,int w,bool lit){
        b.Text=title;b.SetBounds(x,346,w,40);b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderSize=0;
        b.Font=new Font("Segoe UI",14,FontStyle.Bold,GraphicsUnit.Pixel);b.ForeColor=lit?ink:Color.White;
        b.BackColor=lit?amber:Color.FromArgb(40,58,72);b.Cursor=Cursors.Hand;Controls.Add(b);
    }
    public Window(){
        Text="Dolmuş Şoförü   •   iPhone ile oyna";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=ink;ForeColor=Color.White;StartPosition=FormStartPosition.CenterScreen;
        AutoScaleMode=AutoScaleMode.None;FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
        ClientSize=new Size(737,446);
        Line("D34    /    ÜSKÜDAR   →   ÇENGELKÖY",26,21,650,28,14,true,amber);
        Line("Dolmuş Şoförü",24,46,680,56,35,true,Color.White);
        code.SetBounds(29,106,280,280);code.BackColor=Color.White;code.SizeMode=PictureBoxSizeMode.CenterImage;Controls.Add(code);
        empty=Line("Ağ aranıyor…",0,0,280,280,17,true,ink);empty.Parent=code;empty.TextAlign=ContentAlignment.MiddleCenter;
        Line("iPhone ile oyna",334,103,377,34,24,true,Color.White);
        Line("1    Telefonu ve bilgisayarı aynı Wi-Fi ağına bağla.",335,150,392,29,15,false,Color.White);
        Line("2    iPhone kamerasıyla QR kodunu okut.",335,184,390,29,15,false,Color.White);
        Line("3    Safari’de aç ve telefonu yatay çevir.",335,218,390,29,15,false,Color.White);
        Line("BİLGİSAYARIN AĞI",336,269,368,23,12,true,gray);
        network.DropDownStyle=ComboBoxStyle.DropDownList;network.SetBounds(338,293,369,34);network.Font=new Font("Segoe UI",16,GraphicsUnit.Pixel);Controls.Add(network);
        var refresh=new Button();ButtonStyle(copy,"Bağlantıyı kopyala",338,221,true);ButtonStyle(refresh,"Ağları yenile",569,138,false);
        status=Line("",27,406,694,34,14,false,gray);
        network.SelectedIndexChanged+=delegate{Connect();};refresh.Click+=delegate{Scan();};
        copy.Click+=delegate{
            if(server!=null)try{Clipboard.SetText(server.Url);copy.Text="Kopyalandı";}catch{MessageBox.Show(server.Url,Text);}
        };
        Shown+=delegate{Scan();};FormClosed+=delegate{Stop();};
    }
    private void Stop(){
        if(server!=null){server.Dispose();server=null;}
        Image image=code.Image;code.Image=null;if(image!=null)image.Dispose();
        empty.Visible=true;copy.Enabled=false;copy.Text="Bağlantıyı kopyala";
    }
    private void Scan(){
        Stop();network.Items.Clear();
        try{foreach(var a in Address.All().OrderByDescending(a=>a.Rank))network.Items.Add(a);}
        catch(NetworkInformationException){}
        if(network.Items.Count>0)network.SelectedIndex=0;
        else{empty.Text="Yerel ağ bulunamadı";status.Text="Ev ağına bağlan ve Ağları yenile’ye tıkla.";}
    }
    private void Connect(){
        Stop();var addr=network.SelectedItem as Address;if(addr==null)return;
        try{
            server=new GameServer(addr.IP);
            code.Image=MakeQR(server.Url);empty.Visible=false;copy.Enabled=true;
            status.Text="Oyun yüklenince bu pencereyi kapatabilirsin. Tekrar açmak için yeni QR kodunu okut.";
        }catch(Exception e){Stop();empty.Text="Bağlantı kurulamadı";status.Text=e.Message;}
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    internal static Bitmap MakeQR(string address){
        using(var creator=new QRCodeGenerator())
        using(var data=creator.CreateQrCode(address,QRCodeGenerator.ECCLevel.M))
        using(var qr=new QRCode(data))return qr.GetGraphic(274/data.ModuleMatrix.Count);
    }
}
class Program {
    [STAThread] static void Main(){
        AppDomain.CurrentDomain.AssemblyResolve+=delegate(object sender,ResolveEventArgs args){
            if(new AssemblyName(args.Name).Name=="QRCoder")return Assembly.Load(Assets.Read("QRCoder.dll"));
            return null;
        };
        Run();
    }
    [MethodImpl(MethodImplOptions.NoInlining)] static void Run(){
#if VERIFY
        using(var s=new GameServer(IPAddress.Loopback)){
            using(var img=Window.MakeQR(s.Url)){Console.WriteLine("QR "+img.Width+" x "+img.Height);}
            using(var c=new WebClient()){
                c.Proxy=null;var d=c.DownloadData(s.Url);
                if(!d.SequenceEqual(Assets.Game))throw new Exception("Mismatch");
                Console.WriteLine("OK "+d.Length);
                try{c.DownloadData(s.Url+"page.html");throw new Exception("Not blocked");}
                catch(WebException ex){if(((HttpWebResponse)ex.Response).StatusCode!=HttpStatusCode.NotFound)throw;Console.WriteLine("404 OK");}
            }
        }
#else
        Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new Window());
#endif
    }
}
