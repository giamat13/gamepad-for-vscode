# Reads an XInput gamepad and prints "buttons lt rt" on every change ("none" when unplugged).
# Stdin commands: "talk" (Win+H dictation), "say <base64 utf-8>" (type the text and press Enter).
$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class Pad {
    [StructLayout(LayoutKind.Sequential)]
    struct State { public uint packet; public ushort buttons; public byte lt, rt; public short lx, ly, rx, ry; }
    [StructLayout(LayoutKind.Sequential)]
    struct Key { public ushort vk, scan; public uint flags, time; public IntPtr extra; public uint pad1, pad2; }
    [StructLayout(LayoutKind.Sequential)]
    struct Input { public uint type; public Key key; }

    [DllImport("xinput1_4.dll")] static extern int XInputGetState(int index, out State state);
    [DllImport("user32.dll")] static extern uint SendInput(uint count, Input[] inputs, int size);

    static void Send(ushort vk, ushort scan, uint flags) {
        var i = new Input[1];
        i[0].type = 1;
        i[0].key.vk = vk; i[0].key.scan = scan; i[0].key.flags = flags;
        SendInput(1, i, Marshal.SizeOf(typeof(Input)));
    }
    static void Down(ushort vk) { Send(vk, 0, 0); }
    static void Up(ushort vk) { Send(vk, 0, 2); }

    static void Read() {
        string line;
        while ((line = Console.In.ReadLine()) != null) {
            if (line == "talk") { Down(0x5B); Down(0x48); Up(0x48); Up(0x5B); }
            else if (line.StartsWith("say ")) {
                foreach (char c in Encoding.UTF8.GetString(Convert.FromBase64String(line.Substring(4)))) {
                    Send(0, c, 4); Send(0, c, 6);
                }
                Thread.Sleep(100);
                Down(0x0D); Up(0x0D);
            }
        }
        Environment.Exit(0); // VS Code went away
    }

    public static void Run() {
        new Thread(Read) { IsBackground = true }.Start();
        string last = null;
        while (true) {
            string now = "none";
            for (int i = 0; i < 4; i++) {
                State s;
                if (XInputGetState(i, out s) == 0) { now = s.buttons + " " + s.lt + " " + s.rt; break; }
            }
            if (now != last) { Console.WriteLine(now); Console.Out.Flush(); last = now; }
            Thread.Sleep(now == "none" ? 1000 : 16);
        }
    }
}
'@
[Pad]::Run()
