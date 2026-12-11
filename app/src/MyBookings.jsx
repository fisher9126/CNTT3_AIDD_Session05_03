import {useEffect, useState} from 'react';

const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const weekday = WEEKDAYS[date.getDay()];
  const dd = String(day).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${weekday}, ${dd}/${mm}`;
}

export default function MyBookings({onBookRoom}) {
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [editStartTime, setEditStartTime] = useState('');
  const [editEndTime, setEditEndTime] = useState('');
  const [editError, setEditError] = useState('');
  const [changingRoomId, setChangingRoomId] = useState(null);
  const [targetRoomId, setTargetRoomId] = useState('');
  const [changeRoomError, setChangeRoomError] = useState('');
  const [changingRoomSaving, setChangingRoomSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/bookings?owner=Nam').then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách lịch');
        return response.json();
      }),
      fetch('/api/rooms').then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách phòng');
        return response.json();
      }),
    ])
      .then(([bookingsData, roomsData]) => {
        if (active) {
          setBookings(bookingsData);
          setRooms(roomsData);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const cancelBooking = async (id) => {
    setCancellingId(id);
    setError('');
    try {
      const response = await fetch(`/api/bookings/${id}/cancel`, {method: 'PATCH'});
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Không thể hủy lịch');
      }
      setBookings((prev) => prev.filter((item) => item.id !== id));
      setConfirmingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  const startEditing = (booking) => {
    setConfirmingId(null);
    setChangingRoomId(null);
    setChangeRoomError('');
    setEditingId(booking.id);
    setEditStartTime(booking.startTime);
    setEditEndTime(booking.endTime);
    setEditError('');
  };

  const startChangingRoom = (booking) => {
    setConfirmingId(null);
    setEditingId(null);
    setEditError('');
    setChangingRoomId(booking.id);
    const otherRoom = rooms.find((room) => room.id !== booking.roomId);
    setTargetRoomId(otherRoom ? String(otherRoom.id) : '');
    setChangeRoomError('');
  };

  const cancelChangingRoom = () => {
    setChangingRoomId(null);
    setChangeRoomError('');
  };

  const submitRoomChange = async (event, booking) => {
    event.preventDefault();
    if (!targetRoomId || Number(targetRoomId) === booking.roomId) {
      setChangeRoomError('Vui lòng chọn phòng mới khác phòng hiện tại.');
      return;
    }
    setChangingRoomSaving(true);
    setChangeRoomError('');
    try {
      const response = await fetch(`/api/bookings/${booking.id}/change-room`, {
        method: 'PATCH',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({roomId: Number(targetRoomId)}),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setChangeRoomError(result.error || 'Không thể đổi phòng');
        return;
      }
      const listResponse = await fetch('/api/bookings?owner=Nam');
      if (!listResponse.ok) {
        throw new Error('Không tải lại được danh sách lịch');
      }
      const bookingsData = await listResponse.json();
      setBookings(bookingsData);
      setChangingRoomId(null);
      setChangeRoomError('');
    } catch (err) {
      setChangeRoomError(err.message || 'Không thể đổi phòng');
    } finally {
      setChangingRoomSaving(false);
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditError('');
  };

  const saveTimeChange = async (event, id) => {
    event.preventDefault();
    if (!editStartTime || !editEndTime) {
      setEditError('Vui lòng chọn đầy đủ giờ bắt đầu và giờ kết thúc.');
      return;
    }
    if (editEndTime <= editStartTime) {
      setEditError('Giờ kết thúc phải sau giờ bắt đầu.');
      return;
    }
    setBookings((prev) =>
      prev.map((item) => (item.id === id ? {...item, startTime: editStartTime, endTime: editEndTime} : item)),
    );
    setEditingId(null);
  };

  if (loading) {
    return <p className="status-text">Đang tải lịch đặt phòng...</p>;
  }

  return (
    <section className="my-bookings">
      {error && <p className="error-text">{error}</p>}
      {bookings.length === 0 ? (
        <div className="empty-state">
          <p>Bạn chưa có lịch đặt phòng nào.</p>
          <button type="button" className="btn-primary" onClick={onBookRoom}>
            Đặt phòng
          </button>
        </div>
      ) : (
        <div className="booking-list">
          {bookings.map((booking) => {
            const isEditing = editingId === booking.id;
            const isChangingRoom = changingRoomId === booking.id;
            const isConfirming = confirmingId === booking.id;

            return (
              <article key={booking.id} className="booking-card">
                <div className="booking-card-main">
                  <div className="booking-info">
                    <h2 className="booking-title">{booking.title}</h2>
                    <p className="booking-room">{booking.roomName}</p>
                    <p className="booking-time">
                      {formatDate(booking.date)} · {booking.startTime}–{booking.endTime}
                    </p>
                  </div>
                  <div className="booking-actions">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={cancellingId === booking.id}
                          onClick={() => cancelBooking(booking.id)}
                        >
                          Chắc chắn hủy
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          disabled={cancellingId === booking.id}
                          onClick={() => setConfirmingId(null)}
                        >
                          Giữ lại
                        </button>
                      </>
                    ) : (
                      !isEditing &&
                      !isChangingRoom && (
                        <>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startChangingRoom(booking)}
                          >
                            Đổi phòng
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => startEditing(booking)}
                          >
                            Đổi giờ
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingId(null);
                              setEditError('');
                              setChangingRoomId(null);
                              setChangeRoomError('');
                              setConfirmingId(booking.id);
                            }}
                          >
                            Hủy lịch
                          </button>
                        </>
                      )
                    )}
                  </div>
                </div>
                {isChangingRoom && (
                  <form className="booking-edit-form" onSubmit={(event) => submitRoomChange(event, booking)}>
                    <div className="booking-edit-fields">
                      <label>
                        Phòng mới (giữ nguyên {formatDate(booking.date)} · {booking.startTime}–{booking.endTime})
                        <select value={targetRoomId} onChange={(event) => setTargetRoomId(event.target.value)}>
                          {rooms.map((room) => (
                            <option key={room.id} value={room.id} disabled={room.id === booking.roomId}>
                              {room.name} ({room.capacity} người){room.id === booking.roomId ? ' - Phòng hiện tại' : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    {changeRoomError && <p className="booking-edit-error">{changeRoomError}</p>}
                    <div className="booking-edit-actions">
                      <button type="submit" className="btn-primary" disabled={changingRoomSaving}>
                        Xác nhận đổi phòng
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={changingRoomSaving}
                        onClick={cancelChangingRoom}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
                {isEditing && (
                  <form className="booking-edit-form" onSubmit={(event) => saveTimeChange(event, booking.id)}>
                    <div className="booking-edit-fields">
                      <label>
                        Từ
                        <input
                          type="time"
                          value={editStartTime}
                          onChange={(event) => setEditStartTime(event.target.value)}
                        />
                      </label>
                      <label>
                        Đến
                        <input
                          type="time"
                          value={editEndTime}
                          onChange={(event) => setEditEndTime(event.target.value)}
                        />
                      </label>
                    </div>
                    {editError && <p className="booking-edit-error">{editError}</p>}
                    <div className="booking-edit-actions">
                      <button type="submit" className="btn-primary" disabled={savingId === booking.id}>
                        Lưu giờ
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={savingId === booking.id}
                        onClick={cancelEditing}
                      >
                        Đóng
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
