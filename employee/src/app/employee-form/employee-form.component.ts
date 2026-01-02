import { Component, OnInit, ViewChild, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EmployeeformService } from './employee-form.service';
import * as CryptoJS from 'crypto-js';
import { lastValueFrom } from 'rxjs';


@Component({
  selector: 'app-employee-form',
  templateUrl: './employee-form.component.html',
  styleUrls: ['./employee-form.component.css']
})

export class EmployeeFormComponent implements OnInit {

  @ViewChild('fileInput') fileInput!: ElementRef;

  employeeForm!: FormGroup;
  employeeList: any[] = [];
  departmentList: any[] = [];

  selectedFile!: File;
  selectedFiles: File[] = [];        // ✅ for multiple upload
  existingDocumentName: string = '';
  
  proofList: string[] = [];

  //  EDIT MODE FLAGS
  isEditMode: boolean = false;
  editEmpId!: number;

  awsAccessKey: any;
  awsSecretKey: any;
  awsBucketName = "btsworkerfiles";

  constructor(
    private fb: FormBuilder,
    private empService: EmployeeformService
  ) {}

  // ===================== ngOnInit =====================
  ngOnInit(): void {

      // Load ACCESS Key
    this.empService.getAWSAccessKey().subscribe(res => {
      console.log("Encrypted Access Key:", res);
      this.awsAccessKey = this.decrypt(res);
      console.log("Decrypted Access Key:", this.awsAccessKey);
    });

    // Load SECRET Key
    this.empService.getAWSSecretKey().subscribe(res => {
      console.log("Encrypted Secret Key:", res);
      this.awsSecretKey = this.decrypt(res);
      console.log("Decrypted Secret Key:", this.awsSecretKey);
    });


    this.employeeForm = this.fb.group({
      full_name: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern('^[0-9]{10}$')]],
      gender: ['', Validators.required],
      department: ['', Validators.required],
      address: ['', Validators.required],
      aadhaar: [false],
      pan: [false],
      voter: [false],
      skills: [''],
      document_path: ['']
    });

    // LOAD LIST
    this.loadEmployees();

    //  LOAD DEPARTMENT
    this.getDepartment();

    // LOAD EDIT DATA
  this.empService.selectedEmployee$.subscribe(emp => {
    if (emp) {
      this.isEditMode = true;
      this.editEmpId = emp.emp_id;
      this.existingDocumentName = emp.document_path;

     // Wait until department list is loaded
      const patchEmployee = () => {
        if (this.departmentList.length > 0) {
          this.employeeForm.patchValue({
            full_name: emp.full_name,
            email: emp.email,
            phone: emp.phone,
            department: emp.department, // make sure this is dept_id
            gender: emp.gender?.toLowerCase(),
            address: emp.address,
            aadhaar: emp.aadhaar,
            pan: emp.pan,
            voter: emp.voter,
            skills: emp.skills,
            document_path: emp.document_path
          });
        } else {
          // retry after 50ms until departments are loaded
          setTimeout(patchEmployee, 50);
        }
      };

      patchEmployee();
    }
  });
  }

  // Decrypts an AES-encrypted string and returns the original text
  decrypt(encryptedText: string): string {
  const key = CryptoJS.enc.Utf8.parse('NLKpQsoPaeoZ55ul');  // Secret key
  const iv = CryptoJS.enc.Utf8.parse('RbeqxtNXxucHI123');   // Initialization Vector
  const decrypted = CryptoJS.AES.decrypt(encryptedText, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });
  return decrypted.toString(CryptoJS.enc.Utf8);  // Plain text
}

// ===================== GET DEPARTMENT=====================
  getDepartment() {
    this.empService.getDepartment().subscribe({
    next: (res) => {
      this.departmentList = res as any[];
      console.log(res);
    },
    error: (err) => console.error(err)
  });
  }
  
  // ===================== GET EMPLOYEE =====================
  loadEmployees() {
    this.empService.getEmployeeform().subscribe(res => {
      this.employeeList = res as any[];
    });
  }

  // ===================== FILE SELECT =====================
//   onFileSelect(event: any) {
//   if (event.target.files.length > 0) {
//     this.selectedFile = event.target.files[0];
//     this.existingDocumentName = this.selectedFile.name;
//   }
// }-------------------------------------------------------------

// onFileSelect(event: any) {
//     if (event.target.files && event.target.files.length > 0) {
//       this.selectedFiles = Array.from(event.target.files);
//       this.selectedFile = this.selectedFiles[0];
//       this.existingDocumentName = this.selectedFile.name;

//       console.log('Selected files:', this.selectedFiles);
//     }
//   }-----------------------------------------------------------------

onFileSelect(event: any) {
  const input = event.target as HTMLInputElement;

  if (!input.files || input.files.length === 0) {
    this.selectedFiles = [];
    return;
  }

  this.selectedFiles = Array.from(input.files);

  console.log('FILES COUNT:', this.selectedFiles.length);
  console.log('FILES:', this.selectedFiles);
}


  // ===================== SUBMIT (INSERT / UPDATE) =====================
// onSubmit() {
//   if (this.employeeForm.invalid) {
//     this.employeeForm.markAllAsTouched();
//     return;
//   }

//   const formData = {
//     ...this.employeeForm.value,
//     document_path: this.selectedFile
//       ? this.selectedFile.name
//       : this.existingDocumentName
//   };

//   const request = this.isEditMode
//     ? this.empService.updateEmployeeform(this.editEmpId, formData)
//     : this.empService.insertEmployeeform(formData);

//   request.subscribe({
//     next: (res: string) => {
//       alert(res);
//       this.resetForm();
//       this.empService.notifyRefresh(); // 🔥 refresh list automatically
//     },
//     error: (err) => console.error(err)
//   });
// }

onSubmit() {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

//     const payload = {
//   ...this.employeeForm.value,
//   aadhaar: this.employeeForm.value.aadhaar ?? false,
//   pan: this.employeeForm.value.pan ?? false,
//   voter: this.employeeForm.value.voter ?? false,
//   document_path: this.selectedFile
//     ? this.selectedFile.name
//     : this.existingDocumentName
// };

const payload = {
    full_name: this.employeeForm.value.full_name,
    email: this.employeeForm.value.email,
    phone: this.employeeForm.value.phone,
    department: this.employeeForm.value.department,
    DepartmentName: this.employeeForm.value.department,
    gender: this.employeeForm.value.gender,
    address: this.employeeForm.value.address,
    skills: this.employeeForm.value.skills,
    aadhaar: this.employeeForm.value.aadhaar ?? false,
    pan: this.employeeForm.value.pan ?? false,
    voter: this.employeeForm.value.voter ?? false,
    document_path: this.selectedFile
      ? this.selectedFile.name   // backend will update after S3 upload
      : this.existingDocumentName
  };

    const request$ = this.isEditMode
      ? this.empService.updateEmployeeform(this.editEmpId, payload)
      : this.empService.insertEmployeeform(payload);

    // SUBSCRIBE BLOCK HERE
    request$.subscribe({
      next: (res: any) => {
        console.log('Insert API response:', res);
        
        const empId = this.isEditMode 
        ? this.editEmpId : res.emp_id;  // comes from SCOPE_IDENTITY()
    
        if (!empId) {
          console.error('emp_id missing from API response', res);
          alert('Employee saved but emp_id not returned. File upload skipped.');
          return;
        }
        console.log('Employee ID:', empId);

        // 🔥 Upload files to S3
        if (this.selectedFiles.length > 0) {
          console.log('Uploading files for emp_id:', empId);

          this.uploadDocuments(empId)
            .then(() => console.log('S3 upload success'))
            .catch(err => console.error('S3 upload failed', err));
        }

        alert('Employee saved successfully');
        this.resetForm();
        this.empService.notifyRefresh();
      },
      error: err => console.error(err)
    });
  }

  // ===================== UPLOAD DOCUMENTS =====================
  uploadDocuments(emp_id: number): Promise<any> {
    console.log('Inside uploadDocuments, emp_id:', emp_id); // optional learning log
  
  const formData = new FormData();
  this.selectedFiles.forEach(file => {
    formData.append('files', file);
  });

  return lastValueFrom(
    this.empService.uploadToS3(emp_id, formData)
  );
}

  // ===================== DELETE ==============================
  onDelete(emp_id: number) {
    if (confirm('Are you sure?')) {
      this.empService.deleteEmployeeform(emp_id)
        .subscribe(res => {
          alert(res);
          this.loadEmployees();
        });
    }
  }

  // ===================== RESET =====================
  resetForm() {
    this.employeeForm.reset();
    this.isEditMode = false;
    this.editEmpId = 0;
    this.selectedFiles = [];
    this.selectedFile = undefined as any;
    this.existingDocumentName = '';

    // Clear file input
    if(this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

}


