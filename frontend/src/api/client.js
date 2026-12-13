const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && path !== '/auth/login' && path !== '/auth/me') {
      window.dispatchEvent(new CustomEvent('byahero:unauthorized'));
    }
    throw new ApiError(
      data?.message || 'An unexpected error occurred.',
      response.status,
      data?.errors || {}
    );
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    request('/auth/logout', {
      method: 'POST',
    }),
  me: () => request('/auth/me'),
  forgotPassword: (payload) =>
    request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  validateResetToken: (token) =>
    request(`/auth/reset-password/validate?token=${encodeURIComponent(token)}`),
  resetPassword: (payload) =>
    request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload) =>
    request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const profileApi = {
  getOwnProfile: () => request('/profile'),
  updateOwnProfile: (payload) =>
    request('/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const ridesApi = {
  createRide: (payload) =>
    request('/rides', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  searchRides: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        qs.set(k, v);
      }
    });
    const queryStr = qs.toString();
    return request(`/rides${queryStr ? `?${queryStr}` : ''}`);
  },
  getMyRides: (page = 0, size = 10) => request(`/rides/my?page=${page}&size=${size}`),
  updateRideStatus: (rideId, status) =>
    request(`/rides/${rideId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  verifyBoardingCode: (rideId, bookingId, boardingCode) =>
    request(`/rides/${rideId}/bookings/${bookingId}/verify-boarding`, {
      method: 'POST',
      body: JSON.stringify({ boardingCode }),
    }),
  getRideSmsLogs: (rideId) => request(`/rides/${rideId}/sms-logs`),
};

export const routingApi = {
  previewRoute: (points) =>
    request('/routing/preview', {
      method: 'POST',
      body: JSON.stringify({ points }),
    }),
};

export const bookingsApi = {
  requestBooking: (payload) =>
    request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyBookings: (page = 0, size = 10) => request(`/bookings/my?page=${page}&size=${size}`),
  getMySmsInbox: (page = 0, size = 10) => request(`/bookings/sms?page=${page}&size=${size}`),
  respondToBooking: (bookingId, accept) =>
    request(`/bookings/${bookingId}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ accept }),
    }),
  cancelBooking: (bookingId) =>
    request(`/bookings/${bookingId}/cancel`, {
      method: 'POST',
    }),
};

export const dashboardApi = {
  getPassengerDashboard: () => request('/passenger/dashboard'),
  getDriverDashboard: () => request('/driver/dashboard'),
  updateDriverProfile: (payload) =>
    request('/driver/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getAdminDashboard: () => request('/admin/dashboard'),
  getAdminDrivers: (page = 0, size = 10) => request(`/admin/drivers?page=${page}&size=${size}`),
  getAdminUsers: (page = 0, size = 10) => request(`/admin/users?page=${page}&size=${size}`),
  reviewDriverVerification: (driverProfileId, payload) =>
    request(`/admin/drivers/${driverProfileId}/verification`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
