import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject } from 'rxjs';
import { Observable } from 'rxjs';
import * as CryptoJS from 'crypto-js';

import { Subject } from 'rxjs';


@Injectable({
  providedIn: 'root'   // ✅ VERY IMPORTANT
})
export class EmployeeformService { 
  // Create a Subject to trigger refreshes
  private _refreshNeeded$ = new Subject<void>();

  get refreshNeeded$() {
    return this._refreshNeeded$;
  }

  // Helper method to notify listeners
  notifyRefresh() {
    this._refreshNeeded$.next();
  }

  private apiUrl = 'http://localhost:5140/api/Employeeform';

  constructor(private http: HttpClient) {}

   //  Shared selected employee
  private selectedEmployeeSource = new BehaviorSubject<any>(null);
  selectedEmployee$ = this.selectedEmployeeSource.asObservable();

   // ========= SHARE DATA =========
  setSelectedEmployee(emp: any) {
    this.selectedEmployeeSource.next(emp);
  }

  // GET [Department]
  getDepartment() {
    return this.http.get<any[]>(this.apiUrl + '/GetDepartment');
  }

  // GET [Skills]
  getSkills() {
    return this.http.get<any[]>(this.apiUrl + '/GetSkills');
  }

  // GET [Employeeform]
  getEmployeeform() {
    return this.http.get<any[]>(this.apiUrl + '/GetEmployees');
  }

  // INSERT [Employeeform]
  insertEmployeeform(data: any)  {
  return this.http.post(
    this.apiUrl + '/InsertEmployeeform',
     data  
  );
}

  // UPDATE [Employeeform]
  updateEmployeeform(emp_id: number, data: any) {
  return this.http.put(
    this.apiUrl + '/UpdateEmployeeform?emp_id=' + emp_id,
     data,
    { 
      responseType: 'text'
     }   
  );
}

  // DELETE [Employeeform]
  deleteEmployeeform(emp_id: number) {
    return this.http.delete(
      this.apiUrl + '/DeleteEmployeeform?emp_id=' + emp_id,
      { responseType: 'text' } 
    );
  }

  // POST [file upload to S3]
uploadToS3(group_id: number, formData: FormData): Observable<string> {
  const url = `http://localhost:5140/api/Employeeform/UploadToS3/${group_id}`;
  // Add responseType: 'text' as the third argument
  return this.http.post(url, formData, { responseType: 'text' });
}

// GET [S3 Document File To View]
getS3DocumentFile(fileValue: string) {
    return this.http.get<any>(
      'http://localhost:5140/api/Employeeform/GetS3DocumentFile',
      {
        params: { fileValue }
      }
    );
  }

getAWSSecretKey(): Observable<string> {
  return this.http.get(
    "https://external.balajitransports.in/api/DBConnectionString/GetAmazons3CredentialsS3SecretKey",
    { responseType: 'text' }
  );
}

getAWSAccessKey(): Observable<string> {
  return this.http.get(
    "https://external.balajitransports.in/api/DBConnectionString/GetAmazons3CredentialsS3AccessKey",
    { responseType: 'text' }
  );
}

}