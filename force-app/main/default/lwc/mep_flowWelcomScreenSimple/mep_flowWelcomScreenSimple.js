import { LightningElement, api } from 'lwc';

export default class Mep_flowWelcomScreenSimple extends LightningElement {
    @api title = 'Create Expense for Remaining Amount';
    @api subtitle = 'Use this flow to create an expense from the remaining bill amount.';
    @api note = "Click 'Continue' to proceed with the process.";
    @api iconName = 'utility:moneybag';
}