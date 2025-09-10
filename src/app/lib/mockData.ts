// Persistent mock data store using localStorage for demo functionality
const STORAGE_KEY = 'bidlens_opportunities';

// Initialize with default data if localStorage is empty
const getInitialOpportunities = () => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        console.error('Error parsing stored opportunities:', e);
      }
    }
  }
  
  return [
    {
      id: '1',
      source: 'sam.gov',
      source_record_id: 'DEMO001',
      title: 'IT Services Contract',
      type: 'rfp',
      status: 'open',
      organization_name: 'Department of Defense',
      agency: 'DOD',
      amount_min: 50000,
      amount_max: 500000,
      due_at: '2024-12-31T23:59:59Z',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-15T10:30:00Z',
      is_public: true,
      summary: 'Comprehensive IT services and support contract for government operations.',
      naics_codes: ['541511', '541512'],
      states: ['CA', 'NY', 'TX'],
      set_asides: ['SDB', 'WOSB']
    },
    {
      id: '2',
      source: 'grants.gov',
      source_record_id: 'DEMO002',
      title: 'Research Grant Program',
      type: 'grant',
      status: 'open',
      organization_name: 'National Science Foundation',
      agency: 'NSF',
      amount_min: 100000,
      amount_max: 1000000,
      due_at: '2024-11-30T23:59:59Z',
      created_at: '2024-01-01T00:00:00Z',
      updated_at: '2024-01-10T14:20:00Z',
      is_public: true,
      summary: 'Funding opportunity for advanced research in technology and innovation.',
      naics_codes: ['541715'],
      states: ['MA', 'CA'],
      set_asides: []
    }
  ];
};

let mockOpportunities: any[] = getInitialOpportunities();

// Save to localStorage whenever data changes
const saveOpportunities = () => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockOpportunities));
  }
};

// Refresh data from localStorage
const refreshOpportunities = () => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        mockOpportunities = JSON.parse(stored);
      } catch (e) {
        console.error('Error parsing stored opportunities:', e);
      }
    }
  }
};

let mockOrganizations: any[] = [
  {
    id: '1',
    name: 'Department of Defense',
    type: 'government',
    location: 'Washington, DC',
    website: 'https://defense.gov',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  },
  {
    id: '2',
    name: 'National Science Foundation',
    type: 'government',
    location: 'Alexandria, VA',
    website: 'https://nsf.gov',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
];

let mockDocuments: any[] = [
  {
    id: '1',
    opportunity_id: '1',
    name: 'RFP_Requirements.pdf',
    file_size: 2048576,
    file_type: 'application/pdf',
    download_url: 'https://example.com/rfp.pdf',
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z'
  }
];

// Mock API functions that simulate database operations
export const mockAPI = {
  opportunities: {
    select: (query: string = "*") => ({
      order: (column: string, options?: any) => ({
        limit: (count: number) => ({
          then: (callback: (result: any) => void) => {
            setTimeout(() => {
              refreshOpportunities(); // Refresh from localStorage
              callback({ data: mockOpportunities, error: null });
            }, 500); // Simulate network delay
          }
        })
      }),
      then: (callback: (result: any) => void) => {
        setTimeout(() => {
          refreshOpportunities(); // Refresh from localStorage
          callback({ data: mockOpportunities, error: null });
        }, 300);
      },
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const filtered = mockOpportunities.filter(item => item[column] === value);
            callback({ data: filtered, error: null });
          }, 300);
        }
      }),
      or: (condition: string) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            callback({ data: mockOpportunities, error: null });
          }, 300);
        }
      })
    }),
    insert: (records: any[]) => ({
      then: (callback: (result: any) => void) => {
        setTimeout(() => {
          const newRecords = records.map((record, index) => ({
            ...record,
            id: (mockOpportunities.length + index + 1).toString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            // Ensure all required fields have defaults
            type: record.type || 'rfp',
            status: record.status || 'open',
            is_public: record.is_public !== undefined ? record.is_public : true,
            title: record.title || 'Untitled Opportunity',
            source: record.source || 'unknown',
            source_record_id: record.source_record_id || 'unknown',
            set_asides: Array.isArray(record.set_asides) ? record.set_asides : [],
            naics_codes: Array.isArray(record.naics_codes) ? record.naics_codes : [],
            states: Array.isArray(record.states) ? record.states : [],
            regions: Array.isArray(record.regions) ? record.regions : [],
            eligibility: Array.isArray(record.eligibility) ? record.eligibility : [],
            funding_purpose: Array.isArray(record.funding_purpose) ? record.funding_purpose : [],
            sectors: Array.isArray(record.sectors) ? record.sectors : []
          }));
          mockOpportunities.push(...newRecords);
          saveOpportunities(); // Persist to localStorage
          callback({ data: newRecords, error: null });
        }, 800);
      }
    }),
    update: (updates: any) => ({
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const index = mockOpportunities.findIndex(item => item[column] === value);
            if (index !== -1) {
              mockOpportunities[index] = { ...mockOpportunities[index], ...updates, updated_at: new Date().toISOString() };
              saveOpportunities(); // Persist to localStorage
              callback({ data: [mockOpportunities[index]], error: null });
            } else {
              callback({ data: null, error: { message: 'Record not found' } });
            }
          }, 400);
        }
      })
    }),
    delete: () => ({
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const index = mockOpportunities.findIndex(item => item[column] === value);
            if (index !== -1) {
              mockOpportunities.splice(index, 1);
              saveOpportunities(); // Persist to localStorage
              callback({ data: null, error: null });
            } else {
              callback({ data: null, error: { message: 'Record not found' } });
            }
          }, 400);
        }
      }),
      neq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            mockOpportunities = [];
            saveOpportunities(); // Persist to localStorage
            callback({ data: null, error: null });
          }, 600);
        }
      })
    })
  },
  organizations: {
    select: (query: string = "*") => ({
      order: (column: string, options?: any) => ({
        limit: (count: number) => ({
          then: (callback: (result: any) => void) => {
            setTimeout(() => {
              callback({ data: mockOrganizations, error: null });
            }, 400);
          }
        })
      }),
      then: (callback: (result: any) => void) => {
        setTimeout(() => {
          callback({ data: mockOrganizations, error: null });
        }, 300);
      },
      or: (condition: string) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            callback({ data: mockOrganizations, error: null });
          }, 300);
        }
      })
    }),
    insert: (records: any[]) => ({
      then: (callback: (result: any) => void) => {
        setTimeout(() => {
          const newRecords = records.map((record, index) => ({
            ...record,
            id: (mockOrganizations.length + index + 1).toString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }));
          mockOrganizations.push(...newRecords);
          callback({ data: newRecords, error: null });
        }, 600);
      }
    }),
    update: (updates: any) => ({
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const index = mockOrganizations.findIndex(item => item[column] === value);
            if (index !== -1) {
              mockOrganizations[index] = { ...mockOrganizations[index], ...updates, updated_at: new Date().toISOString() };
              callback({ data: [mockOrganizations[index]], error: null });
            } else {
              callback({ data: null, error: { message: 'Record not found' } });
            }
          }, 400);
        }
      })
    }),
    delete: () => ({
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const index = mockOrganizations.findIndex(item => item[column] === value);
            if (index !== -1) {
              mockOrganizations.splice(index, 1);
              callback({ data: null, error: null });
            } else {
              callback({ data: null, error: { message: 'Record not found' } });
            }
          }, 400);
        }
      }),
      neq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            mockOrganizations = [];
            callback({ data: null, error: null });
          }, 600);
        }
      })
    })
  },
  documents: {
    select: (query: string = "*") => ({
      order: (column: string, options?: any) => ({
        limit: (count: number) => ({
          then: (callback: (result: any) => void) => {
            setTimeout(() => {
              const enrichedDocs = mockDocuments.map(doc => ({
                ...doc,
                opportunity: mockOpportunities.find(opp => opp.id === doc.opportunity_id)
              }));
              callback({ data: enrichedDocs, error: null });
            }, 400);
          }
        })
      }),
      then: (callback: (result: any) => void) => {
        setTimeout(() => {
          const enrichedDocs = mockDocuments.map(doc => ({
            ...doc,
            opportunity: mockOpportunities.find(opp => opp.id === doc.opportunity_id)
          }));
          callback({ data: enrichedDocs, error: null });
        }, 300);
      },
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const filtered = mockDocuments.filter(item => item[column] === value);
            callback({ data: filtered, error: null });
          }, 300);
        }
      }),
      or: (condition: string) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            callback({ data: mockDocuments, error: null });
          }, 300);
        }
      })
    }),
    insert: (records: any[]) => ({
      then: (callback: (result: any) => void) => {
        setTimeout(() => {
          const newRecords = records.map((record, index) => ({
            ...record,
            id: (mockDocuments.length + index + 1).toString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }));
          mockDocuments.push(...newRecords);
          callback({ data: newRecords, error: null });
        }, 600);
      }
    }),
    update: (updates: any) => ({
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const index = mockDocuments.findIndex(item => item[column] === value);
            if (index !== -1) {
              mockDocuments[index] = { ...mockDocuments[index], ...updates, updated_at: new Date().toISOString() };
              callback({ data: [mockDocuments[index]], error: null });
            } else {
              callback({ data: null, error: { message: 'Record not found' } });
            }
          }, 400);
        }
      })
    }),
    delete: () => ({
      eq: (column: string, value: any) => ({
        then: (callback: (result: any) => void) => {
          setTimeout(() => {
            const index = mockDocuments.findIndex(item => item[column] === value);
            if (index !== -1) {
              mockDocuments.splice(index, 1);
              callback({ data: null, error: null });
            } else {
              callback({ data: null, error: { message: 'Record not found' } });
            }
          }, 400);
        }
      })
    })
  }
};

export const getMockData = () => {
  refreshOpportunities(); // Always get latest data
  return {
    opportunities: [...mockOpportunities],
    organizations: [...mockOrganizations],
    documents: [...mockDocuments]
  };
};

// Export function to get current opportunity count
export const getOpportunityCount = () => {
  refreshOpportunities();
  return mockOpportunities.length;
};

// Clear storage for debugging
export const clearStorage = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
    mockOpportunities = getInitialOpportunities();
  }
};