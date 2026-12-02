import { useEffect, useState } from 'react';

interface Property {
  id: string;
  name: string;
  city: string;
  state: string;
}

interface Room {
  id: string;
  name: string;
  description: string;
  baseRatePaise: number;
  maxOccupancy: number;
}

interface RatePlan {
  id: string;
  code: string;
  name: string;
  rateModifierPercent: number;
}

export default function Widget({ propertySlug }: { propertySlug: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(tomorrow);
  const [property, setProperty] = useState<Property | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [ratePlans, setRatePlans] = useState<RatePlan[]>([]);
  const [loading, setLoading] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [adults, setAdults] = useState(2);
  const [bookingResult, setBookingResult] = useState<{ reference: string; totalPaise: number } | null>(null);
  const [error, setError] = useState('');

  async function searchAvailability() {
    setLoading(true);
    setError('');
    setBookingResult(null);
    try {
      const res = await fetch(
        `/api/inventory/availability?propertySlug=${encodeURIComponent(propertySlug)}&checkIn=${checkIn}&checkOut=${checkOut}`
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to load availability');
        return;
      }
      setProperty(data.property);
      setRooms(data.rooms ?? []);
      setRatePlans(data.ratePlans ?? []);
      if (data.ratePlans?.length > 0 && !selectedPlanId) {
        setSelectedPlanId(data.ratePlans[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    searchAvailability();
  }, [propertySlug]);

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!property || !selectedRoom || !selectedPlanId) return;
    setError('');
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey: `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        propertyId: property.id,
        roomCategoryId: selectedRoom.id,
        ratePlanId: selectedPlanId,
        checkIn,
        checkOut,
        quantity: 1,
        adults,
        children: 0,
        guestName,
        guestEmail,
        guestPhone,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? 'Booking failed');
      return;
    }
    setBookingResult({
      reference: data.booking.bookingReference,
      totalPaise: data.booking.totalPaise,
    });
    setSelectedRoom(null);
  }

  return (
    <div className="max-w-2xl mx-auto p-5 border rounded-xl shadow-sm bg-white space-y-4">
      <div className="border-b pb-3">
        <h2 className="text-xl font-bold text-slate-900">
          {property ? property.name : 'Loading Hotel...'}
        </h2>
        {property && (
          <p className="text-xs text-slate-500">{property.city}, {property.state}</p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 items-end">
        <label className="text-xs font-medium text-slate-600">
          Check-in
          <input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="mt-1 block w-full border rounded-md px-2 py-1.5 text-sm" />
        </label>
        <label className="text-xs font-medium text-slate-600">
          Check-out
          <input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="mt-1 block w-full border rounded-md px-2 py-1.5 text-sm" />
        </label>
        <button onClick={searchAvailability} disabled={loading} className="bg-amber-600 hover:bg-amber-700 text-white font-medium py-2 rounded-md text-sm">
          {loading ? 'Checking...' : 'Search Rooms'}
        </button>
      </div>

      {error && <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded">{error}</div>}

      {bookingResult && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-900">
          <div className="font-bold">Reservation Created (Pending Payment)</div>
          <div>Reference: <span className="font-mono font-semibold">{bookingResult.reference}</span></div>
          <div>Total (incl. 12% GST): ₹{(bookingResult.totalPaise / 100).toLocaleString('en-IN')}</div>
        </div>
      )}

      {rooms.length > 0 && !selectedRoom && (
        <div className="space-y-3">
          {rooms.map((room) => (
            <div key={room.id} className="p-3 border rounded-lg flex justify-between items-center">
              <div>
                <div className="font-semibold text-sm">{room.name}</div>
                <div className="text-xs text-slate-500">Max {room.maxOccupancy} guests</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="font-bold text-sm">₹{(room.baseRatePaise / 100).toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-slate-400">per night</div>
                </div>
                <button
                  onClick={() => setSelectedRoom(room)}
                  className="px-3 py-1.5 bg-slate-900 text-white text-xs rounded-md hover:bg-slate-800"
                >
                  Book Now
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedRoom && (
        <form onSubmit={handleBook} className="border-t pt-4 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="font-semibold text-sm">Booking: {selectedRoom.name}</h3>
            <button type="button" onClick={() => setSelectedRoom(null)} className="text-xs text-slate-500 underline">Change Room</button>
          </div>
          <select className="w-full border rounded px-3 py-1.5 text-sm" value={selectedPlanId} onChange={(e) => setSelectedPlanId(e.target.value)}>
            {ratePlans.map((rp) => (
              <option key={rp.id} value={rp.id}>{rp.name} ({rp.rateModifierPercent >= 0 ? `+${rp.rateModifierPercent}%` : `${rp.rateModifierPercent}%`})</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input className="border rounded px-3 py-1.5 text-sm" placeholder="Guest Full Name" value={guestName} onChange={(e) => setGuestName(e.target.value)} required />
            <input className="border rounded px-3 py-1.5 text-sm" type="number" min={1} max={selectedRoom.maxOccupancy} value={adults} onChange={(e) => setAdults(Number(e.target.value))} required />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input className="border rounded px-3 py-1.5 text-sm" type="email" placeholder="Email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} required />
            <input className="border rounded px-3 py-1.5 text-sm" placeholder="Phone" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} required />
          </div>
          <button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 rounded-md text-sm">
            Confirm & Hold Room
          </button>
        </form>
      )}
    </div>
  );
}
