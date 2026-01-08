/**
* @File Name : MonthlyBillingEstimateHandler.cls
* @Description :
* @Author :
* @Last Modified By :
* @Last Modified On : December 28, 2025
* @Modification Log :
*==============================================================================
* Ver | Date | Author | Modification
*==============================================================================
* 1.0 | December 28, 2025 |   | Initial Version
**/

public class MonthlyBillingEstimateHandler {
	
	public class Estimate{
		@AuraEnabled
		public integer day { get; set; }

		@AuraEnabled
		public decimal perDayAmount { get; set; }

		@AuraEnabled
		public decimal estmAmountn1 { get; set; }

		@AuraEnabled
		public decimal estmAmount0 { get; set; }

		@AuraEnabled
		public decimal estmAmountp1 { get; set; }

		@AuraEnabled
		public integer avlDays { get; set; }
	}



	@AuraEnabled
	public static List<Estimate> getEstimatesValues(decimal amount,integer estDays,decimal availableAmount,integer availableDays){
		List<Integer> estmRange = buildRange(estDays,5);

		List<Estimate> result = new List<Estimate>();

		for(Integer i : estmRange){
			
			if (i == 0) {
                continue; // avoid division by zero
            }

			Estimate e = new Estimate();
			e.day = i;
			e.perDayAmount = (amount/i).setScale(2, RoundingMode.HALF_UP);
			e.estmAmountn1 = availableAmount + (e.perDayAmount*(availableDays-1));
			e.estmAmount0 = availableAmount + (e.perDayAmount*availableDays);
			e.estmAmountp1 = availableAmount + (e.perDayAmount*(availableDays+1));
			e.avlDays = availableDays;
			// System.debug(i);
			// System.debug(e);
			result.add(e);
		}

		return result;
	}

	private static List<Integer> buildRange(integer center,integer span){
		Integer start = Math.max(0, center - span);
        Integer stop = center + span;
        List<Integer> out = new List<Integer>();
        for (integer n = start; n <= stop; n++){
			out.add(n);
		} 
        return out;
	}
}