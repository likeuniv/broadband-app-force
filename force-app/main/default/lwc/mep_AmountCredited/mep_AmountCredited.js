// monthlyBillingSummary.js
import { LightningElement, api, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

import getMonthlyBillingData from '@salesforce/apex/MonthlyBillingController.getMonthlyBillingData';
import updateAmountCredited from '@salesforce/apex/MonthlyBillingController.updateAmountCredited';

export default class Mep_AmountCredited extends LightningElement {
    @api recordId;

    monthlyBilling;
    error;
    isModalOpen = false;
    confirmationMessage = '';
    isSubmitting = false;

    localCheckedValue;

    // keep a reference to the wire for refreshApex
    wiredResult;

    @wire(getMonthlyBillingData, { monthlyBillingId: '$recordId' })
    wiredMonthlyBilling(value) {
        this.wiredResult = value;
        const { error, data } = value || {};
        if (data) {
            this.monthlyBilling = data;
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.monthlyBilling = undefined;
        }
    }

    // ---------- Getters (computed UI state) ----------
    get totalAmountClaimed() {
        return this.monthlyBilling?.Total_Claimed_Amount__c ?? 0;
    }

    get isAmountCredited() {
        return !!(this.monthlyBilling?.Amount_Credited__c);
    }

    // softer modern themes rather than slds-theme_error/success
    get amountBackgroundClass() {
        return this.isAmountCredited ? 'amount-bg--credited' : 'amount-bg--pending';
    }

    get amountTextClass() {
        return this.isAmountCredited ? 'amount-text--credited' : 'amount-text--pending';
    }

    get statusText() {
        return this.isAmountCredited ? 'Credited' : 'Pending';
    }

    get toggleButtonText() {
        return this.isAmountCredited ? 'Mark as Pending' : 'Mark as Credited';
    }

    get hasError() {
        return !!this.error;
    }

    get errorMessage() {
        const e = this.error;
        if (!e) return '';
        return e?.body?.message ?? e?.message ?? 'Unknown error';
    }


    // Icon name based on status
    get statusIconName() {
        // Pending → clock; Credited → check
        return this.isAmountCredited ? 'utility:success' : 'utility:clock';
    }

    // Icon class that matches your text/background theme
    get statusIconClass() {
        // Reuse the same text color classes for consistency
        return this.isAmountCredited ? 'amount-text--credited' : 'amount-text--pending';
    }

    // Screen-reader friendly text
    get statusAssistiveText() {
        return this.isAmountCredited ? 'Credited' : 'Pending';
    }




    // ---------- Handlers ----------
    handleCheckboxChange(e){
        this.localCheckedValue = e.target.checked;
    }

    handleToggleClick() {
        this.confirmationMessage = this.isAmountCredited
            ? 'Are you sure you want to mark this as Pending?'
            : 'Are you sure you want to mark this as Credited?';
        
        if(this.localCheckedValue){
            this.isModalOpen = true;
        }else{
            this.toast('Nahhh!!','Please check the checkbox to confirm credit','warning');
        }
    }

    async handleConfirm() {
        this.isSubmitting = true;
        try {
            await this.updateAmountCreditedStatus();
            this.isModalOpen = false;
            this.toast('Success', 'Status updated successfully.', 'success');
        } catch (err) {
            const msg = err?.body?.message ?? err?.message ?? 'Failed to update.';
            this.toast('Error', msg, 'error');
        } finally {
            this.isSubmitting = false;
        }
    }

    handleCancel() {
        if (!this.isSubmitting) {
            this.isModalOpen = false;
        }
    }

    async updateAmountCreditedStatus() {
        // Optimistically compute the desired state
        const desiredState = !this.isAmountCredited;

        // Call Apex
        const result = await updateAmountCredited({
            monthlyBillingId: this.recordId,
            amountCredited: desiredState
        });

        // Option 1: Update local state with server-returned record
        this.monthlyBilling = result;

        // Option 2: Strict refresh from wire to ensure consistency
        try {
            await refreshApex(this.wiredResult);
        } catch {
            // ignore refresh errors; local state is updated already
        }
    }

    // ---------- Utilities ----------
    toast(title, message, variant = 'info') {
        this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
    }
}