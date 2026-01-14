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

  groupId!: number;

  skillsList: any[] = [];
  selectedSkills: number[] = [];

  dropdownOpen: boolean = false;

// Returns comma-separated skill names for the dropdown button
selectedSkillsNames(): string {
  if (!this.skillsList || !this.selectedSkills.length) return '';
  const names = this.skillsList
    .filter(skill => this.selectedSkills.includes(skill.skills_id))
    .map(skill => skill.skills);
  return names.join(', ');
}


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
      //skills: [[]]
      //skills: ['']
      //document_path: ['']
    });

    // LOAD LIST
    this.loadEmployees();

    //  LOAD DEPARTMENT
    this.getDepartment();

    // LOAD SKILLS
    this.getSkills();

    // LOAD EDIT DATA
  this.empService.selectedEmployee$.subscribe(emp => {
    if (emp) {
      this.isEditMode = true;
      this.editEmpId = emp.emp_id;

      // ✅ VERY IMPORTANT (ADD THIS LINE)
      this.groupId = emp.group_id;

      this.existingDocumentName = emp.document_path;

       // ✅ AUTO-FILL CHECKBOXES
    this.selectedSkills = emp.skill_ids
  ? emp.skill_ids.split(',').map((x: string) => Number(x))
  : [];
    //   console.log('EDIT skills string:', emp.skills);
    // console.log('EDIT selectedSkills:', this.selectedSkills);

    console.log('EDIT skill_ids string:', emp.skill_ids);
console.log('EDIT selectedSkills array:', this.selectedSkills);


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
            voter: emp.voter
            //skills: emp.skills
            //document_path: emp.document_path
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

  // ===================== GET SKILLS=======================
  getSkills() {
  this.empService.getSkills().subscribe(res => {
    this.skillsList = res;
  });
}

onSkillChange(skillId: number, event: any) {
  if (event.target.checked) {
    this.selectedSkills.push(skillId);
  } else {
    this.selectedSkills = this.selectedSkills.filter(id => id !== skillId);
  }
}
  
  // ===================== GET EMPLOYEE =====================
  loadEmployees() {
    this.empService.getEmployeeform().subscribe(res => {
      this.employeeList = res as any[];
    });
  }

  // ===================== FILE SELECT =====================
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
// Prevent double submission
isSubmitting = false;

onSubmit() {

  if (this.employeeForm.invalid || this.isSubmitting) {
    this.employeeForm.markAllAsTouched();
    return;
  }

  this.isSubmitting = true;

  // Build clean payload
  const payload: any = {
    full_name: this.employeeForm.value.full_name,
    email: this.employeeForm.value.email,
    phone: this.employeeForm.value.phone,
    department: Number(this.employeeForm.value.department),
    gender: this.employeeForm.value.gender,
    address: this.employeeForm.value.address,
    //skills: this.employeeForm.value.skills,
    skills: this.selectedSkills,
    //skills: this.selectedSkills.join(','),  // Convert [1,2,3] → "1,2,3"

    aadhaar: this.employeeForm.value.aadhaar ?? false,
    pan: this.employeeForm.value.pan ?? false,
    voter: this.employeeForm.value.voter ?? false,

    // IMPORTANT
    group_id: this.isEditMode ? this.groupId : 0
  };

  

  const request$ = this.isEditMode
    ? this.empService.updateEmployeeform(this.editEmpId, payload)
    : this.empService.insertEmployeeform(payload);

  request$.subscribe({
    next: async (res: any) => {

      // ✅ Capture group_id returned from API (INSERT only)
      if (!this.isEditMode && res?.group_id) {
        this.groupId = res.group_id;
      }

      // ✅ Upload documents once using confirmed groupId
      if (this.selectedFiles.length > 0 && this.groupId) {
        try {
          await this.uploadDocuments(this.groupId);
          console.log('All documents uploaded successfully');
        } catch (err) {
          console.error('Document upload failed', err);
        }
      }

      alert(`Employee saved successfully (Group ID: ${this.groupId})`);
      this.resetForm();
      this.empService.notifyRefresh();
      this.isSubmitting = false;
    },

    error: (err) => {
      console.error('Save failed', err);
      this.isSubmitting = false;
    }
  });
}

  // ===================== UPLOAD DOCUMENTS =====================
async uploadDocuments(group_id: number): Promise<any> {
  const formData = new FormData();

  this.selectedFiles.forEach(file => {
    formData.append('files', file);
  });

  return lastValueFrom(
    this.empService.uploadToS3(group_id, formData)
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

    // this.skillsList = [];
    this.selectedSkills = [];


    //for selected files
    this.selectedFiles = [];
    this.selectedFile = undefined as any;
    this.existingDocumentName = '';

    // Clear file input
    if(this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

}


