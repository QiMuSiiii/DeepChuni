function theoryStormMarkup(){
 const arcs=[
  'M882 -20 851 36 893 54 832 112 875 138 823 193 862 214 801 278 854 309 812 348 858 379 817 442 850 474 823 530 M875 138 931 161 911 207 957 232 M854 309 921 332 899 370 955 409',
  'M982 6 935 51 963 91 913 137 947 174 913 238 948 271 903 319 942 365 913 414 963 454 930 520 M913 137 863 158 884 186 M913 414 873 433 893 465',
  'M56 -16 82 36 48 66 88 107 58 142 89 193 55 221 83 264 42 312 77 347 45 391 73 431 39 483 65 523 M58 142 119 165 101 193 M42 312 105 330 89 365'
 ];
 return `<div class="theory-storm" aria-hidden="true"><span class="theory-aura"></span><svg class="theory-lightning" viewBox="0 0 1000 500" preserveAspectRatio="none" focusable="false">${arcs.map((d,i)=>`<g class="theory-bolt bolt-${i}"><path class="bolt-halo" d="${d}"/><path class="bolt-edge" d="${d}"/><path class="bolt-core" d="${d}"/></g>`).join('')}</svg>${[12,26,65,74,87,95].map((x,i)=>`<i class="theory-particle" style="--spark-x:${x}%;--spark-delay:${-i*.83}s;--spark-time:${4+i*.41}s"></i>`).join('')}</div>`;
}
