import React, { useEffect, useMemo, useState } from "react";
import { Plus, Trash2, Edit2, CalendarDays, Home, BarChart2 } from "lucide-react";

/** ----------------- Types ----------------- */
// using JSDoc for clarity
/**
 * @typedef {Object} Booking
 * @property {string} id
 * @property {string} room
 * @property {string} guestName
 * @property {string} contact
 * @property {string} purpose
 * @property {string} checkin   // YYYY-MM-DD
 * @property {string} checkout  // YYYY-MM-DD
 * @property {number} price
 */

/** ----------------- Constants ----------------- */
const ROOM_LIST = [
  { name: "Phòng Share 4", detail: "4 giường dorm" },
  { name: "Phòng Share 8", detail: "8 giường dorm" },
  { name: "Vui Zen", detail: "Phòng riêng cho 2 người hoặc gia đình" },
  { name: "Vui Nest", detail: "Phòng riêng cho 2 người hoặc gia đình" },
];

const CHECKIN_TIME = "11:00";
const CHECKOUT_TIME = "09:00"; // trước 9h ngày trả phòng

const LS_KEY = "vuihaus_bookings_v1";

/** ----------------- Helpers ----------------- */
function uuid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function daysBetween(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const diff = (e.getTime() - s.getTime()) / (1000 * 3600 * 24);
  return diff > 0 ? diff : 0;
}

function isOverlap(a, b) {
  // overlap if date ranges intersect
  return !(new Date(a.checkout) <= new Date(b.checkin) || new Date(a.checkin) >= new Date(b.checkout));
}

/** ----------------- UI ----------------- */
function Button({ children, onClick, color = "black", ...rest }) {
  const styles =
    color === "red"
      ? "background:#dc2626;color:#fff"
      : color === "gray"
      ? "background:#e5e7eb;color:#111"
      : "background:#111;color:#fff";
  return (
    <button onClick={onClick} style={{ padding: "8px 14px", borderRadius: 12, fontSize: 14, fontWeight: 600, ...rest.style, ...{transition:'all .15s'} }}>
      <span style={{ all: "unset" }}></span>
      <span style={{}}>{children}</span>
      <style>{`button:hover{filter:brightness(0.95)} `}</style>
    </button>
  );
}

/** ----------------- App ----------------- */
export default function App() {
  const [bookings, setBookings] = useState(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [editing, setEditing] = useState(null);
  const [view, setView] = useState("form"); // form | calendar | report

  const [form, setForm] = useState({
    room: ROOM_LIST[0].name,
    guestName: "",
    contact: "",
    purpose: "",
    checkin: "",
    checkout: "",
    price: 0,
  });

  useEffect(() => {
    localStorage.setItem(LS_KEY, JSON.stringify(bookings));
  }, [bookings]);

  function resetForm() {
    setForm({ room: ROOM_LIST[0].name, guestName: "", contact: "", purpose: "", checkin: "", checkout: "", price: 0 });
    setEditing(null);
  }

  function saveBooking() {
    if (!form.guestName || !form.checkin || !form.checkout) {
      alert("Vui lòng điền đầy đủ tên khách, ngày check-in và check-out");
      return;
    }
    const newDraft = { id: editing?.id || uuid(), ...form };
    // conflict check within the same room
    const conflicts = bookings.filter(
      (b) => b.room === newDraft.room && (editing ? b.id !== editing.id : true) && isOverlap(b, newDraft)
    );
    if (conflicts.length) {
      if (!window.confirm("Khoảng ngày trùng với 1 đặt phòng khác trong cùng phòng. Vẫn lưu?")) {
        return;
      }
    }
    if (editing) {
      setBookings((prev) => prev.map((b) => (b.id === newDraft.id ? newDraft : b)));
    } else {
      setBookings((prev) => [...prev, newDraft]);
    }
    resetForm();
  }

  function deleteBooking(id) {
    if (window.confirm("Xóa đặt phòng này?")) {
      setBookings((prev) => prev.filter((b) => b.id !== id));
      if (editing?.id === id) resetForm();
    }
  }

  const grouped = useMemo(() => {
    const map = {};
    ROOM_LIST.forEach((r) => (map[r.name] = []));
    bookings.forEach((b) => {
      if (!map[b.room]) map[b.room] = [];
      map[b.room].push(b);
    });
    // sort each room by checkin date
    Object.keys(map).forEach((k) => map[k].sort((a, b) => new Date(a.checkin) - new Date(b.checkin)));
    return map;
  }, [bookings]);

  /** -------- Calendar View data -------- */
  const allDates = useMemo(() => {
    const set = new Set();
    bookings.forEach((b) => {
      const start = new Date(b.checkin);
      const end = new Date(b.checkout);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        set.add(d.toISOString().slice(0, 10));
      }
    });
    return Array.from(set).sort();
  }, [bookings]);

  /** -------- Report View data -------- */
  const report = useMemo(() => {
    return ROOM_LIST.map((r) => {
      const roomBookings = bookings.filter((b) => b.room === r.name);
      const nights = roomBookings.reduce((sum, b) => sum + daysBetween(b.checkin, b.checkout), 0);
      const total = roomBookings.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
      return { room: r.name, nights, total };
    });
  }, [bookings]);

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(#fff, #f3f4f6)", padding: 24 }}>
      <header style={{ maxWidth: 1120, margin: "0 auto", paddingBottom: 12, textAlign: "center" }}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>🏠 Vui Haus – Quản lý đặt phòng</h1>
        <p style={{ color: "#6b7280", fontSize: 13, marginTop: 4 }}>
          Check-in: {CHECKIN_TIME} • Check-out: trước {CHECKOUT_TIME}
        </p>
        <div style={{ marginTop: 12, display: "flex", gap: 8, justifyContent: "center" }}>
          <Button color={view === "form" ? "black" : "gray"} onClick={() => setView("form")}>Đặt phòng</Button>
          <Button color={view === "calendar" ? "black" : "gray"} onClick={() => setView("calendar")}>Lịch phòng</Button>
          <Button color={view === "report" ? "black" : "gray"} onClick={() => setView("report")}>Báo cáo thu chi</Button>
        </div>
      </header>

      {view === "form" && (
        <main style={{ maxWidth: 1120, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          <div style={{ background: "#fff", borderRadius: 20, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,.06)" }}>
            <h2 style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 700, marginBottom: 12 }}>
              <CalendarDays size={18} /> {editing ? "Chỉnh sửa đặt phòng" : "Tạo đặt phòng"}
            </h2>
            <div style={{ display: "grid", gap: 12 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Phòng</label>
                <select
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                  style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                >
                  {ROOM_LIST.map((r) => (
                    <option key={r.name}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Tên khách</label>
                <input
                  value={form.guestName}
                  onChange={(e) => setForm({ ...form, guestName: e.target.value })}
                  placeholder="VD: Nguyễn Văn A"
                  style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Thông tin liên lạc</label>
                <input
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  placeholder="SĐT hoặc Email"
                  style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                />
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Mục đích</label>
                <input
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  placeholder="VD: Nghỉ dưỡng, công tác..."
                  style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 600 }}>Ngày check-in</label>
                  <input
                    type="date"
                    value={form.checkin}
                    onChange={(e) => setForm({ ...form, checkin: e.target.value })}
                    style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 13, fontWeight: 600 }}>Ngày check-out</label>
                  <input
                    type="date"
                    value={form.checkout}
                    onChange={(e) => setForm({ ...form, checkout: e.target.value })}
                    style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                  />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Giá (VNĐ)</label>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  placeholder="0"
                  style={{ width: "100%", borderRadius: 12, border: "1px solid #e5e7eb", padding: "8px 12px" }}
                />
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                  * Check-in 11:00 • Check-out trước 09:00 ngày trả phòng.
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginTop: 6 }}>
                {editing && <Button color="gray" onClick={resetForm}>Hủy</Button>}
                <div style={{ marginLeft: "auto" }}>
                  <Button onClick={saveBooking}>{editing ? "Lưu thay đổi" : "Thêm đặt phòng"}</Button>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gap: 16, maxHeight: "70vh", overflow: "auto" }}>
            {ROOM_LIST.map((room) => (
              <div key={room.name} style={{ background: "#fff", borderRadius: 20, padding: 16, boxShadow: "0 1px 3px rgba(0,0,0,.06)" }}>
                <h3 style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 700 }}>
                  <Home size={18} /> {room.name}
                </h3>
                <p style={{ color: "#6b7280", fontSize: 13, margin: "4px 0 10px" }}>{room.detail}</p>
                {grouped[room.name]?.length ? (
                  <div style={{ display: "grid", gap: 8 }}>
                    {grouped[room.name].map((b) => (
                      <div key={b.id} style={{ display: "flex", justifyContent: "space-between", border: "1px solid #e5e7eb", borderRadius: 12, padding: "8px 12px" }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{b.guestName}</div>
                          <div style={{ fontSize: 12, color: "#6b7280" }}>{b.checkin} → {b.checkout}</div>
                          <div style={{ fontSize: 12, color: "#6b7280" }}>{b.contact}</div>
                          {b.purpose && <div style={{ fontSize: 12, fontStyle: "italic", color: "#6b7280" }}>{b.purpose}</div>}
                          <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>{Number(b.price).toLocaleString()}₫</div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => { setEditing(b); setForm(b); }} style={{ padding: 8, borderRadius: 10, color: "#374151" }} title="Sửa">
                            <Edit2 size={16} />
                          </button>
                          <button onClick={() => deleteBooking(b.id)} style={{ padding: 8, borderRadius: 10, color: "#dc2626" }} title="Xóa">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 14, color: "#6b7280" }}>Chưa có đặt phòng.</div>
                )}
              </div>
            ))}
          </div>
        </main>
      )}

      {view === "calendar" && (
        <main style={{ maxWidth: 1120, margin: "0 auto", background: "#fff", borderRadius: 20, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,.06)", overflowX: "auto" }}>
          <h2 style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 700, marginBottom: 12 }}>
            <CalendarDays size={18} /> Lịch phòng
          </h2>
          <table style={{ width: "100%", fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ padding: 8, background: "#f3f4f6", textAlign: "left" }}>Phòng</th>
                {allDates.map((d) => (
                  <th key={d} style={{ padding: 8, background: "#fafafa", textAlign: "center" }}>{d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROOM_LIST.map((room) => (
                <tr key={room.name}>
                  <td style={{ padding: 8, fontWeight: 600 }}>{room.name}</td>
                  {allDates.map((d) => {
                    const booked = bookings.find(
                      (b) => b.room === room.name && new Date(b.checkin) <= new Date(d) && new Date(b.checkout) >= new Date(d)
                    );
                    return (
                      <td key={d} style={{ padding: 6, textAlign: "center", background: booked ? "#bbf7d0" : "#fff" }}>
                        {booked ? booked.guestName : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </main>
      )}

      {view === "report" && (
        <main style={{ maxWidth: 840, margin: "0 auto", background: "#fff", borderRadius: 20, padding: 20, boxShadow: "0 1px 3px rgba(0,0,0,.06)" }}>
          <h2 style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 18, fontWeight: 700, marginBottom: 12 }}>
            <BarChart2 size={18} /> Báo cáo thu chi
          </h2>
          <table style={{ width: "100%", fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ padding: 8, background: "#f3f4f6", textAlign: "left" }}>Phòng</th>
                <th style={{ padding: 8, background: "#f3f4f6", textAlign: "right" }}>Số đêm</th>
                <th style={{ padding: 8, background: "#f3f4f6", textAlign: "right" }}>Tổng thu (₫)</th>
              </tr>
            </thead>
            <tbody>
              {report.map((r) => (
                <tr key={r.room}>
                  <td style={{ padding: 8 }}>{r.room}</td>
                  <td style={{ padding: 8, textAlign: "right" }}>{r.nights}</td>
                  <td style={{ padding: 8, textAlign: "right", fontWeight: 700, color: "#16a34a" }}>{Number(r.total).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </main>
      )}

      <footer style={{ maxWidth: 1120, margin: "24px auto 8px", textAlign: "center", fontSize: 12, color: "#6b7280" }}>
        © {new Date().getFullYear()} Vui Haus – Ứng dụng quản lý đặt phòng. Dữ liệu lưu trên trình duyệt.
      </footer>
    </div>
  );
}
