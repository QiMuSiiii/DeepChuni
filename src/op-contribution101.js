// Partition the full list before pagination, retaining its existing sort order.
const renderContributionCards101=renderCards;
let partitionedRecords=null,partitionedRows=null;
renderCards=function(){
 if(playerOPSelected()&&tab==='records'&&recordsView==='all'&&Array.isArray(list)&&(partitionedRecords!==list||partitionedRows!==rows)){
  const valid=[],other=[];
  for(const row of list)(isChartCountedInPlayerOP(row,rows)?valid:other).push(row);
  list=valid.concat(other);
  partitionedRecords=list;partitionedRows=rows;
 }
 return renderContributionCards101.apply(this,arguments);
};
