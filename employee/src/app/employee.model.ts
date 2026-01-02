export interface EmployeeForm {
  emp_id?: number;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  gender: string;
  address: string;
  skills: string;
  aadhaar: boolean;
  pan: boolean;
  voter: boolean;
  document?: File;
}
