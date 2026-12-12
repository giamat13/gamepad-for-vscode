# Reads an XInput gamepad and prints "buttons lt rt sticks" on every change ("none" when unplugged).
# Stdin commands: "key <virtual key codes>" (press together), "type <base64 utf-8>" (type the text).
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
    // arrows, Home/End, Page Up/Down, Insert, Delete and Win are "extended" keys
    static uint Ext(ushort vk) { return (vk >= 0x21 && vk <= 0x2E) || vk == 0x5B ? 1u : 0u; }
    static void Down(ushort vk) { Send(vk, 0, Ext(vk)); }
    static void Up(ushort vk) { Send(vk, 0, Ext(vk) | 2); }

    // one direction per stick (the dominant axis), as bits: up, down, left, right
    static int Stick(short x, short y) {
        int ax = Math.Abs((int)x), ay = Math.Abs((int)y);
        if (Math.Max(ax, ay) < 20000) return 0;
        return ay >= ax ? (y > 0 ? 1 : 2) : (x < 0 ? 4 : 8);
    }

    static void Read() {
        string line;
        while ((line = Console.In.ReadLine()) != null) {
            if (line.StartsWith("key ")) {
                var keys = Array.ConvertAll(line.Substring(4).Split(' '), ushort.Parse);
                foreach (var k in keys) Down(k);
                Array.Reverse(keys);
                foreach (var k in keys) Up(k);
            }
            else if (line.StartsWith("type ")) {
                foreach (char c in Encoding.UTF8.GetString(Convert.FromBase64String(line.Substring(5)))) {
                    Send(0, c, 4); Send(0, c, 6);
                }
                Thread.Sleep(100);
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
                if (XInputGetState(i, out s) == 0) { now = s.buttons + " " + s.lt + " " + s.rt + " " + (Stick(s.lx, s.ly) | Stick(s.rx, s.ry) << 4); break; }
            }
            if (now != last) { Console.WriteLine(now); Console.Out.Flush(); last = now; }
            Thread.Sleep(now == "none" ? 1000 : 16);
        }
    }
}
'@
[Pad]::Run()
