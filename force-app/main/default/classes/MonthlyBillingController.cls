/**
* @File Name : MonthlyBillingController.cls
* @Description :
* @Author :
* @Last Modified By :
* @Last Modified On : December 25, 2025
* @Modification Log :
*==============================================================================
* Ver | Date | Author | Modification
*==============================================================================
* 1.0 | December 25, 2025 |   | Initial Version
**/

// MonthlyBillingController.cls
public with sharing class MonthlyBillingController {
    
    @AuraEnabled(cacheable=true)
    public static List<Expense__c> getRelatedExpenses(String monthlyBillingId) {
        List<Expense__c> expenses = [
            SELECT Id, Name, Amount__c, Bill_Start_Date__c, Bill_End_Date__c, 
                   No_of_Days__c, Amount_claimed__c
            FROM Expense__c 
            WHERE Monthly_Billing__c = :monthlyBillingId
            ORDER BY Bill_Start_Date__c ASC
        ];
        return expenses;
    }

    @AuraEnabled(cacheable=true)
    public static Monthly_Billing__c getMonthlyBillingData(String monthlyBillingId) {
        return [
            SELECT Id, Name, Total_Claimed_Amount__c, Amount_Credited__c
            FROM Monthly_Billing__c 
            WHERE Id = :monthlyBillingId
        ][0];
    }
    
    @AuraEnabled
    public static Monthly_Billing__c updateAmountCredited(String monthlyBillingId, Boolean amountCredited) {
        Monthly_Billing__c billing = new Monthly_Billing__c(
            Id = monthlyBillingId,
            Amount_Credited__c = amountCredited
        );
        
        update billing;
        
        // Return updated record
        return [
            SELECT Id, Name, Total_Claimed_Amount__c, Amount_Credited__c
            FROM Monthly_Billing__c 
            WHERE Id = :monthlyBillingId
        ][0];
    }
}