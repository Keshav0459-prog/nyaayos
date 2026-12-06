export const legalContent = {
  en: {
    nav: { privacy: 'Privacy', terms: 'Terms', disclaimer: 'Disclaimer', grievance: 'Grievance' },
    review: 'Pending legal review. Do not submit personal or tenancy information until final terms and launch approval are in place.',
    footer: 'Pending legal review and operator contact details. Personal information must not be collected before launch approval.',
    pages: {
      privacy: { title: 'Privacy notice', sections: [
        ['Service status', 'NyaayOS is not open to real-user data collection. If the service is later enabled, account details and records submitted to its configured server may be stored by the operator.'],
        ['Purpose and sharing', 'The service is designed to organise tenancy records. No third-party data processor is configured in this build. The operator must publish approved recipients and purposes before launch.'],
        ['Retention and your requests', 'Account JSON export, account anonymisation/deletion, and consent withdrawal endpoints are available. On account deletion, documents linked to condition-report evidence are retained and uploader identifiers are anonymised; other documents uploaded by that account are deleted. Shared tenancy, rent, condition, and audit records may also remain. A complete retention schedule is not yet implemented, and this policy requires confirmation by qualified counsel before launch.'],
        ['Contact', 'A privacy contact and data controller details must be supplied by the operator before real-user collection begins.']
      ] },
      terms: { title: 'Terms of use', sections: [
        ['Service availability', 'The pilot is not open to real-user data collection. Access may be unavailable until all launch and legal review requirements are complete.'],
        ['Permitted use', 'Do not submit personal, financial, identity, tenancy, or third-party information until the operator announces an approved launch. Do not attempt to access another person’s tenancy or documents.'],
        ['No service commitment', 'Availability, retention, support, and production security commitments have not been established. The operator must publish final terms and contact details after review.'],
        ['Governing terms', 'The operator and qualified counsel must complete the governing-law, dispute, and consumer-rights language before launch.']
      ] },
      disclaimer: { title: 'Legal information disclaimer', sections: [
        ['Not legal advice', 'This is general information, not legal advice. A document has received advocate review only if its record identifies the assigned, verified advocate and records the review.'],
        ['Record accuracy', 'NyaayOS does not independently validate identity, property title, transfers of money, signatures, or legal compliance. A generated PDF is not an official receipt, filing, or certificate.'],
        ['Local law', 'Rajasthan-specific examples may be incomplete, outdated, or unsuitable for a particular dispute. Ask an enrolled advocate to review the current law and facts before relying on a document.']
      ] },
      grievance: { title: 'Grievance process', sections: [
        ['Grievance process', 'The operator should acknowledge a grievance, provide a case reference, protect the information received, and explain the expected response time. A qualified lawyer must review the final process.'],
        ['Contact details', 'Grievance officer name, postal address, email, and response deadline: TO BE PROVIDED BY THE OPERATOR BEFORE LAUNCH.'],
        ['Do not send sensitive files', 'This site is not an approved secure grievance channel. Do not send identity documents, bank details, or confidential case papers through it.']
      ] }
    }
  },
  hi: {
    nav: { privacy: 'गोपनीयता', terms: 'उपयोग की शर्तें', disclaimer: 'अस्वीकरण', grievance: 'शिकायत' },
    review: 'कानूनी समीक्षा लंबित है। अंतिम शर्तें और लॉन्च मंज़ूरी होने तक व्यक्तिगत या किरायेदारी की जानकारी न भेजें।',
    footer: 'कानूनी समीक्षा और संचालक के संपर्क विवरण लंबित हैं। लॉन्च मंज़ूरी से पहले व्यक्तिगत जानकारी नहीं ली जानी चाहिए।',
    pages: {
      privacy: { title: 'गोपनीयता सूचना', sections: [
        ['सेवा की स्थिति', 'NyaayOS अभी वास्तविक उपयोगकर्ताओं की जानकारी लेने के लिए खुला नहीं है। सेवा शुरू होने पर खाते और रिकॉर्ड की जानकारी संचालक के कॉन्फ़िगर किए गए सर्वर पर रखी जा सकती है।'],
        ['उद्देश्य और साझा करना', 'सेवा किरायेदारी के रिकॉर्ड व्यवस्थित करने के लिए बनाई गई है। इस बिल्ड में कोई तृतीय-पक्ष डेटा प्रोसेसर कॉन्फ़िगर नहीं है। लॉन्च से पहले संचालक को स्वीकृत प्राप्तकर्ताओं और उद्देश्यों की जानकारी देनी होगी।'],
        ['रखने की अवधि और आपके अनुरोध', 'खाते का JSON निर्यात, खाते की पहचान हटाने/खाता हटाने और सहमति वापस लेने के API उपलब्ध हैं। खाता हटाने पर मकान की दशा संबंधी रिपोर्ट के साक्ष्य से जुड़े दस्तावेज़ रखे जाते हैं और अपलोडकर्ता की पहचान हटा दी जाती है; उस खाते के अन्य अपलोड किए दस्तावेज़ हटाए जाते हैं। साझा किरायेदारी, किराया, मकान की दशा और ऑडिट रिकॉर्ड भी रह सकते हैं। रिकॉर्ड रखने की पूरी समय-सीमा अभी लागू नहीं है। लॉन्च से पहले योग्य वकील से इस नीति की पुष्टि आवश्यक है।'],
        ['संपर्क', 'वास्तविक उपयोगकर्ताओं की जानकारी लेने से पहले संचालक को गोपनीयता संपर्क और डेटा नियंत्रक का विवरण देना होगा।']
      ] },
      terms: { title: 'उपयोग की शर्तें', sections: [
        ['सेवा की उपलब्धता', 'पायलट वास्तविक उपयोगकर्ताओं की जानकारी लेने के लिए अभी खुला नहीं है। सभी लॉन्च और कानूनी समीक्षा आवश्यकताएँ पूरी होने तक सेवा उपलब्ध नहीं हो सकती।'],
        ['अनुमत उपयोग', 'संचालक द्वारा स्वीकृत लॉन्च की सूचना देने तक व्यक्तिगत, वित्तीय, पहचान, किरायेदारी या किसी तीसरे व्यक्ति की जानकारी न भेजें। किसी अन्य व्यक्ति की किरायेदारी या दस्तावेज़ तक पहुँचने का प्रयास न करें।'],
        ['सेवा की कोई गारंटी नहीं', 'उपलब्धता, रिकॉर्ड रखने, सहायता और उत्पादन सुरक्षा की प्रतिबद्धताएँ अभी तय नहीं हुई हैं। समीक्षा के बाद संचालक को अंतिम शर्तें और संपर्क विवरण प्रकाशित करने होंगे।'],
        ['लागू शर्तें', 'लॉन्च से पहले संचालक और योग्य वकील को लागू कानून, विवाद और उपभोक्ता अधिकारों की भाषा पूरी करनी होगी।']
      ] },
      disclaimer: { title: 'कानूनी जानकारी का अस्वीकरण', sections: [
        ['कानूनी सलाह नहीं', 'यह सामान्य जानकारी है, कानूनी सलाह नहीं। किसी दस्तावेज़ की अधिवक्ता समीक्षा तभी मानी जाए जब उसके रिकॉर्ड में नियुक्त, सत्यापित अधिवक्ता और समीक्षा का विवरण हो।'],
        ['रिकॉर्ड की शुद्धता', 'NyaayOS पहचान, संपत्ति का स्वामित्व, धन हस्तांतरण, हस्ताक्षर या कानूनी अनुपालन की स्वतंत्र पुष्टि नहीं करता। बनाया गया PDF आधिकारिक रसीद, दाखिला या प्रमाणपत्र नहीं है।'],
        ['स्थानीय कानून', 'राजस्थान से जुड़े उदाहरण अधूरे, पुराने या किसी खास विवाद के लिए अनुपयुक्त हो सकते हैं। किसी दस्तावेज़ पर भरोसा करने से पहले वर्तमान कानून और तथ्यों की समीक्षा नामांकित अधिवक्ता से कराएँ।']
      ] },
      grievance: { title: 'शिकायत प्रक्रिया', sections: [
        ['शिकायत प्रक्रिया', 'संचालक को शिकायत प्राप्त होने की पुष्टि करनी चाहिए, संदर्भ संख्या देनी चाहिए, मिली जानकारी की सुरक्षा करनी चाहिए और उत्तर की अपेक्षित समय-सीमा बतानी चाहिए। अंतिम प्रक्रिया की समीक्षा योग्य वकील से होनी चाहिए।'],
        ['संपर्क विवरण', 'शिकायत अधिकारी का नाम, डाक पता, ईमेल और उत्तर की समय-सीमा: लॉन्च से पहले संचालक द्वारा दिया जाना है।'],
        ['संवेदनशील फ़ाइलें न भेजें', 'यह साइट स्वीकृत सुरक्षित शिकायत माध्यम नहीं है। इसमें पहचान दस्तावेज़, बैंक विवरण या गोपनीय मुकदमे के कागज़ न भेजें।']
      ] }
    }
  }
};
