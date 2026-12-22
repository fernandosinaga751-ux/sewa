// Ilustrasi perjalanan: mobil melaju di tepi danau, awan bergeser, jalur ke titik tujuan bergerak
export default function TripScene() {
  return (
    <div className="sc">
      <div className="sc-t"><h1>Jelajahi Sumatera Utara</h1><p>Pilih paket, tentukan tanggal, berangkat.</p></div>
      <svg viewBox="0 0 800 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="640" cy="55" r="28" fill="#f4b41a" />
        <g className="sc-cl" fill="#fff" opacity=".7"><ellipse cx="120" cy="45" rx="46" ry="12" /><ellipse cx="145" cy="36" rx="24" ry="14" /><ellipse cx="470" cy="70" rx="38" ry="9" /></g>
        <path d="M0 160 130 70l80 60 90-85 130 115Z" fill="#2c7a6b" />
        <path d="M300 160 500 75l90 55 80-45 130 75Z" fill="#165a52" />
        <rect y="150" width="800" height="35" fill="#3d9bb0" />
        <path className="sc-rt" d="M60 140Q200 80 330 125T600 100" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
        <path className="sc-pin" d="M600 100c-14-18-14-34 0-34s14 16 0 34Z" fill="#e5533d" />
        <rect y="182" width="800" height="38" fill="#0e3b36" />
        <path className="sc-rd" d="M0 202H800" stroke="#f4b41a" strokeWidth="3" strokeDasharray="28 22" />
        <g className="sc-car">
          <path d="M0 190v-20q0-6 8-7l14-2 14-17q3-3 8-3h40q8 0 10 8l5 16q9 2 9 10v15Z" fill="#f4b41a" />
          <path d="M30 160l11-13h18v13Zm35-13h18l5 13H65Z" fill="#0e3b36" />
          <circle cx="25" cy="191" r="10" fill="#111" /><circle cx="83" cy="191" r="10" fill="#111" />
        </g>
      </svg>
    </div>
  );
}
