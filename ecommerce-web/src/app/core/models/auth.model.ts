export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;      // ISO date string from the API
  email: string;
  fullName: string;
  roles: string[];
}

export interface MeResponse {
  id: string;
  email: string;
  roles: string[];
}