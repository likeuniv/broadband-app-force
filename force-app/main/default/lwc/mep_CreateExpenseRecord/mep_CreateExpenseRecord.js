import { LightningElement, api, wire, track } from 'lwc';
import getBillingCycleDetails from '@salesforce/apex/MonthlyBillingCycleLWCHandler.getBillingCycleDetails';
import getRelatedExpense from '@salesforce/apex/MonthlyBillingCycleLWCHandler.getRelatedExpense';
import createExpenseRecord from '@salesforce/apex/MonthlyBillingCycleLWCHandler.createExpenseRecord';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

export default class Mep_CreateExpenseRecord extends LightningElement {
  @api recordId = 'a0HIR00001KXCMl2AP';// 'a0HIR00001KXBZR2A5';
  isOpen = false;
  @track billingCycle = {};
  @track expenseRecords = [];
  wiredResult;
  isFormVisible = false;
  isTableVisible = false;
  Amount__c;
  Amount_claimed__c;
  Bill_Start_Date__c;
  Bill_End_Date__c;
  Estimated_Claimable_Days__c;
  Actual_Claimed_Days__c;
  calc_days_between;
  calc_end_date;
  isShowCheckForm = false;
  checkAmount;
  checkAmountValidation = 'Please click button to check after entering amount.'
  acknowledgeExpense;



  get billingCycleAvailable() {
    return Object.keys(this.billingCycle).length > 0;
  }

  get balanceRemainToClaim() {
    const cap = 1000;
    const total = this.billingCycle?.Total_Claimed_Amount__c ?? 0;
    const res = (cap - total).toFixed(2);
    return `${res <= 0 ? 0 : res}/1000`;
  }

  get addedToNextMonth() {
    const currentTotal = this.billingCycle?.Total_Amount__c ?? 0;
    const claimableThisMonth = this.billingCycle?.Total_Claimed_Amount__c ?? 0;
    const res = Number(currentTotal - claimableThisMonth).toFixed(2);
    const val = this.billingCycle?.Added_left_over_amount_to_next_Cycle__c ? '--' : res;
    return `This is excess amount added to next month : ${val}`;
  }

  get daysRemainToClaim() {
    const totalDays = this.billingCycle?.Total_Days_in_Month__c ?? 0;
    const claimedDays = this.billingCycle?.Tota_Actual_Claimed_days__c ?? 0;
    return `${(totalDays - claimedDays)}/${totalDays}`;
  }

  get showTable() {
    return this.isTableVisible;
  }

  get showForm() {
    return this.isFormVisible;
  }

  get btnFormText() {
    return this.isFormVisible ? 'Hide Form' : 'Create Expense';
  }

  get showCheckFrom() {
    return this.billingCycleAvailable && this.isShowCheckForm;
  }

  // Wire to get Billing Cycle Details
  @wire(getBillingCycleDetails, { recId: '$recordId' })
  wiredData(result) {
    this.wiredResult = result;

    const { error, data } = result;

    if (data) {
      this.billingCycle = data[0];
      console.log('Data billingCycle', JSON.stringify(this.billingCycle));
    } else if (error) {
      console.error('Error:', error);
    }
  }

  // Open Modal
  openModal() {
    this.isOpen = true;
  };

  // Close Modal
  closeModal() {
    this.isOpen = false;
  };

  // Handling opening & closing Modal
  handleShowModal() {
    this.openModal();
  }

  // Handling output from child Modal to get estimates
  handleDaySelect(e) {
    const { totalAmount, value } = e.detail;
    const { day, perDayAmount, estmAmount, avlDays } = value[0];
    this.Amount__c = totalAmount;
    this.Amount_claimed__c = avlDays * perDayAmount;
    this.Estimated_Claimable_Days__c = day;
    this.Actual_Claimed_Days__c = avlDays;

    console.log('In parent : ', JSON.stringify(e.detail.value[0]));
    console.log('In parent : ', JSON.stringify(e.detail.totalAmount));
    this.closeModal();
  }

  //Handling field change - works for multiple fields
  handleFieldChange(e) {
    const { name, value } = e.target;
    this[name] = value;
  }

  //Handle Create expense 
  async handleExpenseSubmit(e) {
    e.preventDefault();

    try {
      const resp = await createExpenseRecord({
        parentId: this.recordId,
        amount: this.Amount__c,
        claimedAmount: this.Amount_claimed__c,
        startDate: this.Bill_Start_Date__c,
        endDate: this.Bill_End_Date__c,
        estClaimableDays: this.Estimated_Claimable_Days__c,
        claimDays: this.Actual_Claimed_Days__c
      });
      console.log(resp);
      console.log(JSON.stringify(resp));
      this.toast('Success', `Record created!! ${resp?.Id ?? 'Not found'}`, 'success');
      this.resetFormFields();
      this.handleRefresh();
    } catch (err) {
      // this.toast('Error', JSON.stringify(e.message), 'error');
      // console.log("Error : ",JSON.stringify(e.message));
      // console.log("Error resp : ",JSON.stringify(resp));

      const msg = normalizeError(err);

      // Show error toast
      this.toast('Error', msg, 'error');

      // Diagnostics
      console.error('Error (raw):', err);
      try { console.error('Error (JSON):', JSON.stringify(err)); } catch { /* ignore */ }
    } finally {
      this.handleShowForm();
    }
  }

  //Handle get expense to show a table on btn click
  async handleGetExpRecords() {
    console.log(this.recordId);
    if (this.recordId === '' || this.recordId === undefined) {
      this.toast('Error occured', 'Need recordId to fetch expenses', 'error');
      return;
    } else {
      try {
        this.expenseRecords = await getRelatedExpense({ recId: this.recordId });
        // console.log('Expense record from mep',JSON.stringify(this.expenseRecords));
        this.isTableVisible = this.isTableVisible ? true : !this.isTableVisible;
      } catch (e) {
        this.toast('Error occured', e.getMessage(), 'error');
      }
    }
  }

  //Handle Expense table close
  handleCloseTable() {
    this.isTableVisible = !this.isTableVisible;
    this.expenseRecords = [];
  }

  // Handle Form Toggling
  handleShowForm() {
    this.isFormVisible = !this.isFormVisible;
  }

  //reset form records
  resetFormFields() {
    //Reseting Form Variables
    this.Amount__c = '';
    this.Amount_claimed__c = '';
    this.Bill_Start_Date__c = '';
    this.Bill_End_Date__c = '';
    this.Estimated_Claimable_Days__c = '';
    this.Actual_Claimed_Days__c = '';
    this.calc_days_between = '';
    this.acknowledgeExpense = false;
  }

  // Handle refresh wired data
  async handleRefresh() {
    try {
      await refreshApex(this.wiredResult);
    } catch (e) {
      this.toast('Refresh failed!!', e.getMessage(), error);
    }
  }

  //Handle Calculate days b/w start and end billing dates
  handleCalculateDays() {
    if (this.Bill_Start_Date__c && this.Bill_End_Date__c)
      this.calc_days_between = this.daysBetweenInclusive(this.Bill_Start_Date__c, this.Bill_End_Date__c);
    else
      this.toast('Expecting Both Dates', 'Pls enter both dates', 'error');
  }

  //Handle bill ending date
  handleCalculateEndingDate() {
    if (this.Bill_Start_Date__c && this.Actual_Claimed_Days__c) {

      // Parse start date safely
      //const startDate = parseISODate(this.Bill_Start_Date__c);

      // Inclusive: end = start + (days - 1)
      //const endDate = addDaysUTC(startDate, Number(this.Actual_Claimed_Days__c) - 1);

      // Format exactly as 'YYYY-MM-DD'
      //const endStr = formatDateISO(endDate);

      // Assign back to your field (or return it)
      //this.calc_end_date = endStr;

      const assumedEndDate = new Date(new Date(this.Bill_Start_Date__c));
      assumedEndDate.setDate(new Date(this.Bill_Start_Date__c).getDate()+Number(this.Actual_Claimed_Days__c)-1);

      this.calc_end_date = assumedEndDate.toISOString().split('T')[0];

    }
    else
      this.toast('Expecting Field', 'Pls enter start date and actaul claim days', 'error');
  }

  //Update bill end date
  handleUpdateBillEndDate(){
    if(this.calc_end_date){
      this.Bill_End_Date__c = this.calc_end_date
      this.calc_end_date = '';
    }else{
      this.toast('Not Found', 'Not calculated Estimated end date', 'error');
    }
  }

  //Handle check form 
  handleToggleForm() {
    this.isShowCheckForm = !this.isShowCheckForm;

    //Reset check form
    this.checkAmount = '';
    this.checkAmountValidation = 'Please click button to check after entering amount.';
  }

  //checking amount validation
  checkFormAmount() {
    if (this.checkAmount) {
      if (this.checkAmount > this.balanceRemainToClaim) {
        this.checkAmountValidation = 'Please click estimate button to calculate the approx amount';
      } else {
        this.checkAmountValidation = 'Please proceed to create expense';
      }
    } else {
      this.toast('Enter Check Amount', 'Please enter the check amount to calculate', 'error');
    }
  }

  //handling acknowledge checkbox
  handleCheckboxChange(e) {
    this.acknowledgeExpense = e.target.checked;
  }

  get buttonDisabled() {
    return !this.acknowledgeExpense;
  }


  // Show toast function
  toast(title, message, variant = 'info', mode = 'dismissible') {
    this.dispatchEvent(
      new ShowToastEvent({
        title,
        message,
        variant,
        mode
      })
    );
  }

  //Date utility functions

  //function to find the days in b/w
  daysBetweenInclusive(startYMD, endYMD) {
    // Inclusive: 2025-12-04 to 2025-12-05 → 2 days
    const [sy, sm, sd] = startYMD.split("-").map(Number);
    const [ey, em, ed] = endYMD.split("-").map(Number);

    const start = Date.UTC(sy, sm - 1, sd); // UTC midnight
    const end = Date.UTC(ey, em - 1, ed);

    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.round((end - start) / msPerDay) + 1; // inclusive
  }

  // Adds N calendar days to a date without time-zone drift
  addDaysUTC(date, days) {
    const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    d.setUTCDate(d.getUTCDate() + days);
    return d;
  }

  // Format date as 'YYYY-MM-DD'
  formatDateISO(date) {
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // Parse a string 'YYYY-MM-DD' into a Date (UTC-safe)
  parseISODate(dateStr) {
    // Expect 'YYYY-MM-DD'
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, d));
  }



}