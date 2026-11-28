export const MOCK_DATA = {
  activeTenant: {
    name: "Arjun Sharma",
    email: "arjun.sharma@example.com",
    phone: "+91 98290 98765",
    role: "Tenant",
    city: "Jaipur, Rajasthan",
    tenancy: {
      propertyName: "Flat 402, Royal Palms",
      complex: "Royal Palms Apartments",
      address: "Plot 18-A, Bhagwan Das Road, C-Scheme, Ashok Nagar, Jaipur",
      pinCode: "302001",
      city: "Jaipur",
      state: "Rajasthan",
      term: "11 Months (01 Aug 2024 – 30 Jun 2025)",
      monthlyRent: 28500,
      dueDay: 5,
      securityDeposit: 57000,
      depositMonths: 2,
      depositStatus: "User-recorded on draft • Non-escrow",
      agreementStatus: "Demo draft · review pending",
      advocateName: "Unassigned (demo)",
      landlord: {
        name: "Ramesh Chandra Mehta",
        email: "rcmehta@example.com",
        phone: "+91 98290 12345",
        upi: "rcmehta@okhdfcbank"
      }
    }
  },
  landlordProperties: [
    {
      id: "prop-1",
      name: "Flat 402, Royal Palms",
      unit: "Flat 402",
      type: "Residential Apartment",
      locality: "C-Scheme, Ashok Nagar",
      city: "Jaipur",
      pin: "302001",
      rent: 28500,
      deposit: 57000,
      status: "Occupied",
      tenantName: "Arjun Sharma",
      agreementStatus: "Demo draft · review pending"
    },
    {
      id: "prop-2",
      name: "Plot 12, Mansarovar Villa",
      unit: "Villa 12",
      type: "Independent House",
      locality: "Mansarovar Sector 4",
      city: "Jaipur",
      pin: "302020",
      rent: 34000,
      deposit: 68000,
      status: "Occupied",
      tenantName: "Priya Singhal",
      agreementStatus: "Executed Uploaded"
    },
    {
      id: "prop-3",
      name: "Flat 108, Paota Residency",
      unit: "Flat 108",
      type: "Residential Apartment",
      locality: "Paota B Road",
      city: "Jodhpur",
      pin: "342006",
      rent: 22000,
      deposit: 44000,
      status: "Drafting",
      tenantName: "Vikram Rathore",
      agreementStatus: "Draft in Progress"
    }
  ],
  rentRecords: [
    {
      id: "rent-1",
      period: "December 2024",
      dueDate: "05 Dec 2024",
      amountPaid: 28500,
      datePaid: "04 Dec 2024",
      mode: "UPI",
      reference: "4341908291",
      status: "Acknowledged",
      receiptFile: "Receipt_Dec_2024.pdf"
    },
    {
      id: "rent-2",
      period: "November 2024",
      dueDate: "05 Nov 2024",
      amountPaid: 28500,
      datePaid: "03 Nov 2024",
      mode: "UPI",
      reference: "4311099201",
      status: "Acknowledged",
      receiptFile: "Receipt_Nov_2024.pdf"
    },
    {
      id: "rent-3",
      period: "October 2024",
      dueDate: "05 Oct 2024",
      amountPaid: 28500,
      datePaid: "05 Oct 2024",
      mode: "NEFT",
      reference: "HDFC90218",
      status: "Acknowledged",
      receiptFile: "Receipt_Oct_2024.pdf"
    },
    {
      id: "rent-4",
      period: "September 2024",
      dueDate: "05 Sep 2024",
      amountPaid: 28500,
      datePaid: "04 Sep 2024",
      mode: "UPI",
      reference: "4249102837",
      status: "Acknowledged",
      receiptFile: "Receipt_Sep_2024.pdf"
    },
    {
      id: "rent-5",
      period: "August 2024",
      dueDate: "05 Aug 2024",
      amountPaid: 28500,
      datePaid: "01 Aug 2024",
      mode: "IMPS",
      reference: "421481902",
      status: "Acknowledged",
      receiptFile: "Receipt_Aug_2024.pdf"
    }
  ],
  vaultDocuments: [
    {
      id: "doc-1",
      name: "Rental_Agreement_Draft_v1.2.pdf",
      category: "Agreement Draft",
      size: "2.4 MB",
      dateAdded: "22 Dec 2024",
      access: "Mutual (Tenant & Landlord)",
      status: "Demo example · review pending",
      verified: false
    },
    {
      id: "doc-2",
      name: "MoveIn_Handover_Inspection.pdf",
      category: "Inspection Log",
      size: "4.8 MB",
      dateAdded: "01 Aug 2024",
      access: "Mutual (Tenant & Landlord)",
      status: "Recorded",
      verified: false
    },
    {
      id: "doc-3",
      name: "Deposit_Acknowledgment_Slip.pdf",
      category: "Deposit Record",
      size: "512 KB",
      dateAdded: "01 Aug 2024",
      access: "Mutual (Tenant & Landlord)",
      status: "Demo preview · unsigned",
      verified: false
    },
    {
      id: "doc-4",
      name: "Electricity_Meter_Baseline_Note.pdf",
      category: "Utility Note",
      size: "340 KB",
      dateAdded: "15 Jan 2025",
      access: "Private Tenant Vault",
      status: "Demo preview · unverified",
      verified: false
    }
  ],
  advocateQueue: [
    {
      id: "case-402",
      premises: "Flat 402, Royal Palms, C-Scheme, Jaipur",
      lessor: "Ramesh Chandra Mehta",
      lessee: "Arjun Sharma",
      term: "11 Months Residential",
      status: "Demo example · review pending",
      submissionDate: "20 Dec 2024",
      advocate: "Unassigned (demo)",
      clausesReviewed: 0
    },
    {
      id: "case-108",
      premises: "Flat 108, Paota Residency, Jodhpur",
      lessor: "Ramesh Chandra Mehta",
      lessee: "Vikram Rathore",
      term: "11 Months Residential",
      status: "Pending Review",
      submissionDate: "15 Jan 2025",
      advocate: "Unassigned",
      clausesReviewed: 0
    }
  ],
  invitations: [
    {
      id: "inv-1",
      name: "Arjun Sharma",
      email: "arjun.sharma@example.com",
      role: "Tenant",
      premises: "Flat 402, Royal Palms",
      dateSent: "28 Jul 2024",
      status: "Accepted"
    },
    {
      id: "inv-2",
      name: "Vikram Rathore",
      email: "vikram.rathore@example.com",
      role: "Tenant",
      premises: "Flat 108, Paota Jodhpur",
      dateSent: "15 Jan 2025",
      status: "Pending"
    }
  ],
  notifications: [
    {
      id: "notif-1",
      title: "Demo review example",
      message: "Sample data only. No advocate review or approval has occurred.",
      time: "2 hours ago",
      type: "advocate",
      read: false
    },
    {
      id: "notif-2",
      title: "Rent Payment Recorded",
      message: "Tenant Arjun Sharma logged payment for December 2024 (₹28,500 via UPI).",
      time: "Yesterday",
      type: "payment",
      read: false
    },
    {
      id: "notif-3",
      title: "Tenancy Milestone Alert",
      message: "Notice window for 11-month lease renewal starts in 60 days.",
      time: "3 days ago",
      type: "system",
      read: true
    }
  ]
};



