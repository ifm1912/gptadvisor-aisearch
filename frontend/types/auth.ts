/** Auth types */

export interface User {
  id: number;
  username: string;
  email: string;
  role: "admin" | "viewer";
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  message: string;
}

export interface UserCreateRequest {
  username: string;
  email: string;
  password: string;
  role: "admin" | "viewer";
}

export interface UserUpdateRequest {
  email?: string;
  role?: "admin" | "viewer";
}

export interface ChangePasswordRequest {
  current_password: string;
  new_password: string;
}

export interface AdminResetPasswordRequest {
  new_password: string;
}
