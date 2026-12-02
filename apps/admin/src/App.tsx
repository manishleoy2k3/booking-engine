import { useEffect, useState } from 'react';

interface Room {
  id: string;
  code: string;
  name: string;
  totalRooms: number;
  baseRatePaise: number;
}

interface Property {
  id: string;
  name: string;
  slug: string;
  city: string;
  state: string;
  rooms: Room[];
}

interface Booking {
  id: string;
  bookingReference: string;
  guestName: string;
  checkIn: string;
  checkOut: string;
  totalPaise: number;
  status: string;
}

export default function App() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [health, setHealth] = useState<string>('checking...');
  const [selectedPropId, setSelectedPropId] = useState<string>('');

  // Hotel form state
  const [hotelName, setHotelName] = useState('');
  const [hotelSlug, setHotelSlug] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  // Room form state
  const [roomCode, setRoomCode] = useState('DLX');
  const [roomName, setRoomName] = useState('');
  const [totalRooms, setTotalRooms] = useState(5);
  const [rateInr, setRateInr] = useState(2500);
  const [message, setMessage] = useState('');

  async function loadAll() {
    const [hRes, pRes, bRes] = await Promise.all([
      fetch('/api/health').then((r) => r.json()).catch(() => ({ status: 'offline' })),
      fetch('/api/properties').then((r) => r.json()).catch(() => ({ properties: [] })),
      fetch('/api/bookings').then((r) => r.json()).catch(() => ({ bookings: [] })),
    ]);
    setHealth(hRes.status ?? 'unknown');
    const props: Property[] = pRes.properties ?? [];
    setProperties(props);
    if (props.length > 0 && !selectedPropId) setSelectedPropId(props[0].id);
    setBookings(bRes.bookings ?? []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateHotel(e: React.FormEvent) {
    e.preventDefault();
    setMessage('');
    const res = await fetch('/api/properties', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: hotelName,
        slug: hotelSlug,
        address,
        city,
        state: stateName,
        contactEmail: email,
        contactPhone: phone,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(`Error: ${data.error}`);
      return;
    }
    setMessage(`Onboarded ${hotelName}!`);
    setHotelName('');
    setHotelSlug('');
    setSelectedPropId(data.property.id);
    await loadAll();
  }

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPropId) return;
    setMessage('');
    const res = await fetch('/api/properties/rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        propertyId: selectedPropId,
        code: roomCode,
        name: roomName,
        totalRooms: Number(totalRooms),
        baseRatePaise: Number(rateInr) * 100,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(`Error: ${data.error}`);
      return;
    }
    setMessage(`Added room ${roomName} with 90 days of inventory!`);
    setRoomName('');
    await loadAll();
  }

  const widgetOrigin = 'http://localhost:5174';

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto space-y-8">
      <header className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Booking Engine SaaS — Admin</h1>
          <p className="text-sm text-slate-500">Onboard hotels, configure rooms & prices, and copy embeddable scripts</p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
          API: {health}
        </span>
      </header>

      {message && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
          {message}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <form onSubmit={handleCreateHotel} className="bg-white rounded-xl shadow-sm border p-5 space-y-3">
          <h2 className="text-lg font-semibold">1. Onboard New Hotel</h2>
          <input className="w-full border rounded px-3 py-1.5 text-sm" placeholder="Hotel Name (e.g. Vaishnavi Hotels)" value={hotelName} onChange={(e) => { setHotelName(e.target.value); setHotelSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')); }} required />
          <input className="w-full border rounded px-3 py-1.5 text-sm font-mono" placeholder="Slug (e.g. vaishnavi-hotels)" value={hotelSlug} onChange={(e) => setHotelSlug(e.target.value)} required />
          <div className="grid grid-cols-2 gap-2">
            <input className="border rounded px-3 py-1.5 text-sm" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} required />
            <input className="border rounded px-3 py-1.5 text-sm" placeholder="State" value={stateName} onChange={(e) => setStateName(e.target.value)} required />
          </div>
          <input className="w-full border rounded px-3 py-1.5 text-sm" placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} required />
          <div className="grid grid-cols-2 gap-2">
            <input className="border rounded px-3 py-1.5 text-sm" type="email" placeholder="Contact Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input className="border rounded px-3 py-1.5 text-sm" placeholder="Contact Phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
          <button className="w-full bg-slate-900 text-white py-2 rounded-md text-sm font-medium hover:bg-slate-800">
            Onboard Hotel
          </button>
        </form>

        <form onSubmit={handleCreateRoom} className="bg-white rounded-xl shadow-sm border p-5 space-y-3">
          <h2 className="text-lg font-semibold">2. Add Room & Price</h2>
          <select className="w-full border rounded px-3 py-1.5 text-sm" value={selectedPropId} onChange={(e) => setSelectedPropId(e.target.value)}>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.slug})</option>
            ))}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <input className="border rounded px-3 py-1.5 text-sm font-mono" placeholder="Code (DLX)" value={roomCode} onChange={(e) => setRoomCode(e.target.value)} required />
            <input className="col-span-2 border rounded px-3 py-1.5 text-sm" placeholder="Room Name (e.g. Super Deluxe)" value={roomName} onChange={(e) => setRoomName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-slate-600">
              Total Rooms
              <input className="mt-1 w-full border rounded px-3 py-1.5 text-sm" type="number" min={1} value={totalRooms} onChange={(e) => setTotalRooms(Number(e.target.value))} required />
            </label>
            <label className="text-xs text-slate-600">
              Base Rate (₹ / night)
              <input className="mt-1 w-full border rounded px-3 py-1.5 text-sm" type="number" min={100} value={rateInr} onChange={(e) => setRateInr(Number(e.target.value))} required />
            </label>
          </div>
          <button className="w-full bg-amber-600 text-white py-2 rounded-md text-sm font-medium hover:bg-amber-700">
            Add Room & Seed 90-Day Inventory
          </button>
        </form>
      </div>

      <section className="bg-white rounded-xl shadow-sm border p-5 space-y-4">
        <h2 className="text-lg font-semibold">3. Onboarded Hotels & Integration Snippets</h2>
        {properties.map((p) => (
          <div key={p.id} className="border rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">{p.name}</h3>
                <p className="text-xs text-slate-500">{p.city}, {p.state} • {p.rooms.length} room categories</p>
              </div>
              <a
                href={`${widgetOrigin}/?propertySlug=${p.slug}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-md hover:bg-emerald-700"
              >
                Open Booking Engine ↗
              </a>
            </div>
            <div className="text-xs bg-slate-50 p-2 rounded border font-mono overflow-x-auto">
              {`<div id="quickbook-widget"></div><script src="${widgetOrigin}/src/main.tsx" type="module" data-property-slug="${p.slug}" data-target="quickbook-widget"></script>`}
            </div>
          </div>
        ))}
      </section>

      <section className="bg-white rounded-xl shadow-sm border p-5">
        <h2 className="text-lg font-semibold mb-4">4. Recent Reservations</h2>
        {bookings.length === 0 ? (
          <p className="text-sm text-slate-500">No reservations found yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-slate-500">
                <tr>
                  <th className="py-2">Reference</th>
                  <th className="py-2">Guest</th>
                  <th className="py-2">Dates</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="py-3 font-mono font-medium">{b.bookingReference}</td>
                    <td className="py-3">{b.guestName}</td>
                    <td className="py-3">{b.checkIn} → {b.checkOut}</td>
                    <td className="py-3">₹{(b.totalPaise / 100).toLocaleString('en-IN')}</td>
                    <td className="py-3"><span className="px-2 py-0.5 rounded text-xs bg-slate-100">{b.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
