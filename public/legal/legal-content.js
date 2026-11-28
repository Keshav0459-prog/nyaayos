export const legalContent = {
  en: {
    nav: { privacy: 'Privacy', terms: 'Terms', disclaimer: 'Disclaimer', grievance: 'Grievance' },
    review: 'Draft for discussion only. A qualified lawyer must review this page before launch. Do not submit sensitive personal documents in this demo.',
    footer: 'Draft only. Obtain legal review and provide an actual grievance contact before collecting real user information.',
    pages: {
      privacy: { title: 'Privacy notice', sections: [
        ['What this preview does', 'NyaayOS is currently a product preview. Account details and any records submitted to a configured server may be stored by that operator. Do not enter Aadhaar, bank, identity, or real tenancy information.'],
        ['Purpose and sharing', 'The preview demonstrates account access and tenancy document organisation. No external identity, email, messaging, payment, or government verification provider is connected. The operator must document any future recipients before launch.'],
        ['Retention and your requests', 'Account JSON export, account anonymisation/deletion, and consent withdrawal endpoints are available. Shared tenancy, rent, condition, and audit records may remain after account deletion. A complete retention schedule is not yet implemented. Do not use this preview for records that need guaranteed deletion or long-term preservation.'],
        ['Contact', 'A privacy contact and data controller details must be supplied by the operator before real-user collection begins.']
      ] },
      terms: { title: 'Terms of use', sections: [
        ['Demo status', 'This application is a demonstration. Screens, sample records, generated forms, and manual ledger entries may be simulated and are not evidence of payment, registration, verification, approval, or enforceability.'],
        ['Permitted use', 'Use only fictional or test information. Do not upload sensitive, unlawful, or third-party material. Do not attempt to access another person’s tenancy or documents.'],
        ['No service commitment', 'Availability, retention, support, and production security commitments have not been established. The operator must publish final terms and contact details after review.'],
        ['Governing terms', 'The operator and qualified counsel must complete the governing-law, dispute, and consumer-rights language before launch.']
      ] },
      disclaimer: { title: 'Legal information disclaimer', sections: [
        ['Not legal advice', 'This is general information, not legal advice. Documents are reviewed by an enrolled advocate only where a specific record confirms that a human review occurred; this demo does not imply that any document has been reviewed.'],
        ['No official verification', 'NyaayOS does not verify identity, police records, property title, rent payment, signatures, or government registration through this preview. A generated PDF is not a government receipt or legal certificate.'],
        ['Local law', 'Rajasthan-specific examples may be incomplete, outdated, or unsuitable for a particular dispute. Ask an enrolled advocate to review the current law and facts before relying on a document.']
      ] },
      grievance: { title: 'Grievance process', sections: [
        ['Draft process', 'The operator should acknowledge a grievance, provide a case reference, protect the information received, and explain the expected response time. A qualified lawyer must review the final process.'],
        ['Contact details', 'Grievance officer name, postal address, email, and response deadline: TO BE PROVIDED BY THE OPERATOR BEFORE LAUNCH.'],
        ['Do not send sensitive files', 'This preview is not a secure grievance channel. Do not send identity documents, bank details, or confidential case papers through it.']
      ] }
    }
  },
  hi: {
    nav: { privacy: 'गोपनीयता', terms: 'उपयोग की शर्तें', disclaimer: 'अस्वीकरण', grievance: 'शिकायत' },
    review: 'यह केवल चर्चा के लिए प्रारूप है। लॉन्च से पहले योग्य वकील से समीक्षा आवश्यक है। इस डेमो में संवेदनशील व्यक्तिगत दस्तावेज़ न भेजें।',
    footer: 'केवल प्रारूप। वास्तविक उपयोगकर्ता की जानकारी लेने से पहले कानूनी समीक्षा कराएँ और वास्तविक शिकायत संपर्क दें।',
    pages: {
      privacy: { title: 'गोपनीयता सूचना', sections: [
        ['यह पूर्वावलोकन क्या करता है', 'NyaayOS अभी उत्पाद का पूर्वावलोकन है। खाते की जानकारी और कॉन्फ़िगर किए गए सर्वर पर भेजे गए रिकॉर्ड उस सर्वर के संचालक द्वारा रखे जा सकते हैं। आधार, बैंक, पहचान या वास्तविक किरायेदारी की जानकारी न दें।'],
        ['उद्देश्य और साझा करना', 'यह पूर्वावलोकन खाते तक पहुँच और किरायेदारी दस्तावेज़ व्यवस्थित करने का प्रदर्शन करता है। कोई बाहरी पहचान, ईमेल, संदेश, भुगतान या सरकारी सत्यापन सेवा जुड़ी नहीं है। लॉन्च से पहले संचालक को भविष्य के सभी प्राप्तकर्ताओं की जानकारी देनी होगी।'],
        ['रखने की अवधि और आपके अनुरोध', 'खाते का JSON निर्यात, खाते की पहचान हटाने/खाता हटाने और सहमति वापस लेने के API उपलब्ध हैं। खाता हटाने के बाद साझा किरायेदारी, किराया, स्थिति और ऑडिट रिकॉर्ड रह सकते हैं। पूरी रिकॉर्ड-रखने की समय-सीमा अभी लागू नहीं है। ऐसे रिकॉर्ड के लिए इस पूर्वावलोकन का उपयोग न करें जिन्हें निश्चित रूप से हटाना या लंबे समय तक सुरक्षित रखना आवश्यक हो।'],
        ['संपर्क', 'वास्तविक उपयोगकर्ताओं की जानकारी लेने से पहले संचालक को गोपनीयता संपर्क और डेटा नियंत्रक का विवरण देना होगा।']
      ] },
      terms: { title: 'उपयोग की शर्तें', sections: [
        ['डेमो स्थिति', 'यह ऐप एक प्रदर्शन है। स्क्रीन, नमूना रिकॉर्ड, बनाए गए फ़ॉर्म और मैन्युअल लेजर प्रविष्टियाँ नकली हो सकती हैं; वे भुगतान, पंजीकरण, सत्यापन, मंज़ूरी या कानूनी वैधता का प्रमाण नहीं हैं।'],
        ['अनुमत उपयोग', 'केवल काल्पनिक या परीक्षण जानकारी का उपयोग करें। संवेदनशील, गैरकानूनी या किसी अन्य व्यक्ति की सामग्री अपलोड न करें। किसी अन्य व्यक्ति की किरायेदारी या दस्तावेज़ तक पहुँचने का प्रयास न करें।'],
        ['सेवा की कोई गारंटी नहीं', 'उपलब्धता, रिकॉर्ड रखने, सहायता और उत्पादन सुरक्षा की प्रतिबद्धताएँ अभी तय नहीं हुई हैं। समीक्षा के बाद संचालक को अंतिम शर्तें और संपर्क विवरण प्रकाशित करने होंगे।'],
        ['लागू शर्तें', 'लॉन्च से पहले संचालक और योग्य वकील को लागू कानून, विवाद और उपभोक्ता अधिकारों की भाषा पूरी करनी होगी।']
      ] },
      disclaimer: { title: 'कानूनी जानकारी का अस्वीकरण', sections: [
        ['कानूनी सलाह नहीं', 'यह सामान्य जानकारी है, कानूनी सलाह नहीं। दस्तावेज़ की समीक्षा नामांकित अधिवक्ता तभी करते हैं जब किसी विशिष्ट रिकॉर्ड में मानव समीक्षा की पुष्टि हो; यह डेमो किसी दस्तावेज़ की समीक्षा होने का दावा नहीं करता।'],
        ['सरकारी सत्यापन नहीं', 'इस पूर्वावलोकन में NyaayOS पहचान, पुलिस रिकॉर्ड, संपत्ति का स्वामित्व, किराया भुगतान, हस्ताक्षर या सरकारी पंजीकरण सत्यापित नहीं करता। बनाया गया PDF सरकारी रसीद या कानूनी प्रमाणपत्र नहीं है।'],
        ['स्थानीय कानून', 'राजस्थान से जुड़े उदाहरण अधूरे, पुराने या किसी खास विवाद के लिए अनुपयुक्त हो सकते हैं। किसी दस्तावेज़ पर भरोसा करने से पहले वर्तमान कानून और तथ्यों की समीक्षा नामांकित अधिवक्ता से कराएँ।']
      ] },
      grievance: { title: 'शिकायत प्रक्रिया', sections: [
        ['प्रारूप प्रक्रिया', 'संचालक को शिकायत प्राप्त होने की पुष्टि करनी चाहिए, संदर्भ संख्या देनी चाहिए, मिली जानकारी की सुरक्षा करनी चाहिए और उत्तर की अपेक्षित समय-सीमा बतानी चाहिए। अंतिम प्रक्रिया की समीक्षा योग्य वकील से होनी चाहिए।'],
        ['संपर्क विवरण', 'शिकायत अधिकारी का नाम, डाक पता, ईमेल और उत्तर की समय-सीमा: लॉन्च से पहले संचालक द्वारा दिया जाना है।'],
        ['संवेदनशील फ़ाइलें न भेजें', 'यह पूर्वावलोकन सुरक्षित शिकायत माध्यम नहीं है। इसमें पहचान दस्तावेज़, बैंक विवरण या गोपनीय मुकदमे के कागज़ न भेजें।']
      ] }
    }
  }
};
