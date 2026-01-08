/**
* @File Name : MonthlyBillingCycleLWCHandler.cls
* @Description :
* @Author :
* @Last Modified By :
* @Last Modified On : December 23, 2025
* @Modification Log :
*==============================================================================
* Ver | Date | Author | Modification
*==============================================================================
* 1.0 | December 23, 2025 |   | Initial Version
**/

public class MonthlyBillingCycleLWCHandler {
	@AuraEnabled(cacheable=true)
	public static List<Monthly_Billing__c> getBillingCycleDetails(string recId){
		List<Monthly_Billing__c> billingCycle = [SELECT Id, Name, Total_Amount__c, Total_Claimed_Amount__c, Total_Estimated_claimable_days__c, Tota_Actual_Claimed_days__c, Amount_left_for_next_billing__c, Days_left_for_next_billing__c,Total_Days_in_Month__c,Added_left_over_amount_to_next_Cycle__c FROM Monthly_Billing__c WHERE Id = :recId];

		return billingCycle;
	}

	@AuraEnabled(cacheable=true)
	public static List<Expense__c> getRelatedExpense(string recId){
		List<Expense__c> expRecs = [SELECT Id, Amount__c, Bill_Start_Date__c, Bill_End_Date__c,Monthly_Billing__r.Id  FROM Expense__c WHERE Monthly_Billing__r.Id = :recId ORDER BY Bill_Start_Date__c ASC];

		return expRecs;
	}

	@AuraEnabled
	public static Map<String,String> createExpenseRecord(
		String parentId,
		Decimal amount,
		Decimal claimedAmount,
		String startDate,
		String endDate,
		Decimal estClaimableDays,
		Decimal claimDays
	){
		Map<String,String> resp = new Map<String,String>();
        try{
            Expense__c exp = new Expense__c();
            exp.Amount__c = amount;
            exp.Amount_claimed__c = claimedAmount;
            exp.Monthly_Billing__c = parentId;
            exp.Bill_Start_Date__c = Date.valueOf(startDate);
            exp.Bill_End_Date__c = Date.valueOf(endDate);
            exp.Estimated_Claimable_Days__c = estClaimableDays;
            exp.Actual_Claimed_Days__c = claimDays;
            
            insert exp;
			resp.put('status','success');           
			resp.put('message','Record created Successfully');           
			resp.put('Id',exp.Id);           
          }catch(Exception e){
            resp.put('status','failed');           
			resp.put('message',e.getMessage());           
			resp.put('Id','N/A');    
          }
        return resp;
	}
}