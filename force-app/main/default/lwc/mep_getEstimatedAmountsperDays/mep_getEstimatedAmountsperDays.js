import { LightningElement, track, api } from 'lwc';
import getEstimatesValues from '@salesforce/apex/MonthlyBillingEstimateHandler.getEstimatesValues';
import LightningAlert from 'lightning/alert';

export default class Mep_getEstimatedAmountsperDays extends LightningElement {
    amount;
    estDays;
    availableAmount = 0;
    availableDays
    showForm = true;
    @api isParentAvailable;
    //isParentAvailable = true;
    selectedRecord = [];
    isTableVisible = false;
    @track estimatedValues = [];
    loading = false;

    get visibleForm() {
        return this.showForm && !this.loading;
    }

    get showTable() {
        return (this.isTableVisible && this.estimatedValues.length > 0 && !this.loading);
    }

    get estmn1() {
        return Number(this.availableDays) - 1
    }

    get estmp1() {
        return Number(this.availableDays) + 1
    }

    get isRecordSelected() {
        return !(this.selectedRecord.length);
    }


    handleValueChange(e) {
        this[e.target.name] = e.target.value;
    }

    async handleSubmit(e) {
        e.preventDefault();
        this.loading = true;
        /*console.log('submission prevented');

        this.estimatedValues = this.buildRange(Number(this.estDays), 5)
            .filter(val => val > 0)
            .map(val => {
                const perDay = Number(this.amount) / val;
                const estm = Number(this.availableAmount) + perDay * Number(this.availableDays);

                return {
                    day: val,
                    perDayAmount: Number(perDay.toFixed(2)),   // optional rounding
                    estmAmount: Number(estm.toFixed(2)),        // optional rounding
                    avlDays: Number(this.availableDays)
                };
            });*/

        try {
            this.estimatedValues = await getEstimatesValues({ amount: this.amount, estDays: this.estDays, availableAmount: this.availableAmount, availableDays: this.availableDays });
        } catch (err) {
            console('===Estm Expense Err===', err.body.message);
        }



        console.log(JSON.stringify(this.estimatedValues));
        this.showForm = false;
        this.isTableVisible = true;
        this.loading = false;
    }

    handleRecordSelect(e) {
        this.selectedRecord = this.estimatedValues.filter(rec => rec.day === Number(e.target.value));
    }

    handleSentParent() {
        console.log(JSON.stringify(this.selectedRecord));
        //const payload = {record : this.selectedRecord, isOpen:false};
        this.dispatchEvent(new CustomEvent('dayselect', { detail: { value: this.selectedRecord, totalAmount: Number(this.amount) } }));

    }

    handleBackToForm() {
        console.log('clicked back');
        this.showForm = true;
        this.isTableVisible = false;
        this.estimatedValues = [];
        this.selectedRecord = [];
        //this.availableAmount = 0;
    }

    resetForm() {
        this.availableAmount = 0;
        this.amount = null;
        this.estDays = null;
        this.availableDays = null;
    }

    async chooseBestValue() {
        const msg = this.pickClosestToTarget();
        await LightningAlert.open({
            message: msg,
            theme: 'success', // available themes: info, success, warning, error
            label: 'Best Value',
        });
        
    }




/**
 * Returns the value closest to target (default 1000) from a list,
 * with the constraint that values above target must not exceed target + maxAbove (default 0.99).
 * If two values are equally close, prefers the lower one.
 *
 * @param {Array<number>} values - Array of numeric values.
 * @param {number} [target=1000] - Target number to be near.
 * @param {number} [maxAbove=0.99] - Allowed margin above the target.
 * @returns {number|null} - The best value or null if none fit the constraints.
 */
pickClosestToTarget(){
    if (this.estimatedValues.length < 0){
        console.log('Est has no vals');
        return 'VALUES NOT FOUND';
    }else {
        const values = this.estimatedValues.reduce((acc, val) => [...acc, val.estmAmount0, val.estmAmountn1, val.estmAmountp1], []);
        if (values.length > 0) {
            const target = 1000;
            const maxAbove = 0.99;
            if (!Array.isArray(values) || values.length === 0) return null;

            const upperLimit = target + maxAbove;

            let best = null;
            let bestDist = Infinity;

            for (const v of values) {
                // Skip non-finite numbers
                if (typeof v !== 'number' || !Number.isFinite(v)) continue;

                // Enforce the "above target" cap
                if (v > target && v > upperLimit) continue;

                const dist = Math.abs(v - target);

                // Choose closer distance; break ties by preferring the lower value
                if (
                    dist < bestDist ||
                    (dist === bestDist && v < best)
                ) {
                    best = v;
                    bestDist = dist;
                }
            }

            return `The value to pick is ${best}`;
        } else {
            console.log('Values has no vals');
            return 'VALUES NOT FOUND';
        }
    }

}



    // buildRange(center, span) {
    //     const start = Math.max(0, center - span);
    //     const end = center + span;
    //     const out = [];
    //     for (let n = start; n <= end; n++) out.push(n);
    //     return out;
    // }

}