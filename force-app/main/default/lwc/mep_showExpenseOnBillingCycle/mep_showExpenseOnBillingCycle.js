// monthlyBillingExpenses.js
import { LightningElement, api, track, wire } from 'lwc';
import getRelatedExpenses from '@salesforce/apex/MonthlyBillingController.getRelatedExpenses';


export default class Mep_showExpenseOnBillingCycle extends LightningElement {
    @api recordId;
    @track expenses = [];
    @track error;
    isLoading = true;

    @wire(getRelatedExpenses, { monthlyBillingId: '$recordId' })
    wiredExpenses({ error, data }) {
        if (data) {
            //console.log("Related Exp data ==== ",JSON.stringify(data));
            this.expenses = data;
            this.error = undefined;
            this.isLoading = false;
        } else if (error) {
            this.error = error;
            this.expenses = [];
        }
    }

    get totalAmount(){
        return (Number(this.expenses?.reduce((acc,val)=>acc+val.Amount__c,0)).toFixed(2) || 0)
    }

    get totalClaimAmount(){
        return (Number(this.expenses?.reduce((acc,val)=>acc+val.Amount_claimed__c,0)).toFixed(2) || 0)
    }

    get totalDays(){
        return (this.expenses?.reduce((acc,val)=>acc+val.No_of_Days__c,0) || 0)
    }
}