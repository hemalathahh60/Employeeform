import { Component, OnInit } from '@angular/core';
import { EmployeeformService } from '../employee-form/employee-form.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';


@Component({
  selector: 'app-employee-list',
  templateUrl: './employee-list.component.html',
  styleUrls: ['./employee-list.component.css']
})
export class EmployeeListComponent implements OnInit {

  employeeList: any[] = [];

 // Document viewer state
  docUrls: SafeResourceUrl[] = [];
  fileNames: string[] = [];
  currentIndex = 0;
  isViewerOpen = false;
  isLoading = false;
  documents: any[] = [];
  


  constructor(private empService: EmployeeformService,  private sanitizer: DomSanitizer) {}

  ngOnInit(): void {
    this.loadEmployees();

    // Listen for refresh signals from the service
  this.empService.refreshNeeded$.subscribe(() => {
    this.loadEmployees(); // This runs automatically when notifyRefresh() is called
  });
  }

// ================= VIEW DOCUMENTS IN POPUP =================
   openDocument(documentPath: string) {
    if (!documentPath) {
      alert('No document available');
      return;
    }

    const files = documentPath
      .split(',')
      .map(f => f.trim())
      .filter(f => f);

    if (files.length === 0) {
      alert('No document available');
      return;
    }

    this.docUrls = new Array(files.length); // preserve index
    this.fileNames = files;
    this.currentIndex = 0;
    this.isViewerOpen = true;
    this.isLoading = true;

    let loadedCount = 0;

    files.forEach((file, index) => {
      this.empService.getS3DocumentFile(file).subscribe({
        next: (res) => {
          this.docUrls[index] = this.sanitizer.bypassSecurityTrustResourceUrl(res.downloadUrl);
          loadedCount++;
          if (loadedCount === files.length) this.isLoading = false;
        },
        error: (err) => {
          console.error('Error loading document:', file, err);
          this.docUrls[index] = '';
          loadedCount++;
          if (loadedCount === files.length) this.isLoading = false;
        }
      });
    });
  }


  // ================= NAVIGATION =================
  nextFile() {
    if (this.currentIndex < this.docUrls.length - 1) {
      this.currentIndex++;
    }
  }

  prevFile() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
    }
  }

  closePopup() {
    this.docUrls = [];
    this.fileNames = [];
    this.currentIndex = 0;
    this.isViewerOpen = false;
    this.isLoading = false;
  }

  // ================= LOAD EMPLOYEES =================
  loadEmployees() {
    this.empService.getEmployeeform().subscribe({
      next: (res: any) => {
        this.employeeList = res as any[];
      },
      error: (err) => {
        console.error('Error loading employees', err);
      }
    });
  }

  // ================EDIT=====================
  onEdit(emp: any) {
  this.empService.setSelectedEmployee(emp);
}


  // ================= DELETE =================
  onDelete(emp_id: number) {
    if (confirm('Are you sure you want to delete this employee?')) {
      this.empService.deleteEmployeeform(emp_id).subscribe({
        next: () => {
          alert('Employee deleted');
          this.loadEmployees();
        },
        error: (err) => {
          console.error('Delete failed', err);
        }
      });
    }
  }
}