'use strict';
// Preserve ambiguous cross-context wording from the existing dictionary.
// Reader Writer overrides retain priority when the dictionary is refreshed.
(function(){
 const convs=window.NS_EDITORIAL_FR_CONVS || {}, social=window.NS_EDITORIAL_FR_SOCIAL || {};
 const combined=Object.assign(Object.create(null),convs,social);
 for(const key of Object.keys(convs))if(Object.hasOwn(social,key)&&convs[key]!==social[key])delete combined[key];
 const docs=window.NS_EDITORIAL_FR_DOCUMENTS || {};
 for(const [key,value] of Object.entries(docs))if(!Object.hasOwn(convs,key)&&!Object.hasOwn(social,key))combined[key]=value;
 const web=window.NS_EDITORIAL_FR_WEB || {};
 for(const [key,value] of Object.entries(web))if(!Object.hasOwn(convs,key)&&!Object.hasOwn(social,key)&&!Object.hasOwn(docs,key))combined[key]=value;
 Object.assign(window.NS_LOCALES.fr,combined);
})();
