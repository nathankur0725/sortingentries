"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabaseClient";
import { getOpportunityCount } from "../../../lib/mockData";
import Link from "next/link";

type Opportunity = {
  id: string;
  source: string;
  source_record_id: string;
  source_url?: string;
  type: string;
  status: string;
  is_public: boolean;
  organization_id?: string;
  organization_name?: string;
  agency?: string;
  funder?: string;
  title: string;
  summary?: string;
  description?: string;
  solicitation_number?: string;
  contract_type?: string;
  set_asides?: string[];
  naics_codes?: string[];
  eligibility?: string[];
  funding_purpose?: string[];
  sectors?: string[];
  location?: string;
  regions?: string[];
  states?: string[];
  amount_min?: number;
  amount_max?: number;
  posted_at?: string;
  due_at?: string;
  deadline_text?: string;
  created_at: string;
  updated_at: string;
  metadata?: any;
};

export default function OpportunitiesListPage() {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [filteredOpportunities, setFilteredOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedOpportunities, setSelectedOpportunities] = useState<Set<string>>(new Set());

  const loadOpportunities = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from("opportunities")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;
      
      setOpportunities(data || []);
      setFilteredOpportunities(data || []);
    } catch (err: any) {
      setError(err.message);
    }
    
    setLoading(false);
  };

  const applyFilters = () => {
    let filtered = [...opportunities];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(opp => 
        opp.title.toLowerCase().includes(term) ||
        opp.organization_name?.toLowerCase().includes(term) ||
        opp.agency?.toLowerCase().includes(term) ||
        opp.description?.toLowerCase().includes(term) ||
        opp.summary?.toLowerCase().includes(term)
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(opp => opp.status === statusFilter);
    }

    // Type filter
    if (typeFilter !== "all") {
      filtered = filtered.filter(opp => opp.type === typeFilter);
    }

    // Date filter
    if (dateFilter !== "all") {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      filtered = filtered.filter(opp => {
        const updatedAt = new Date(opp.updated_at);
        switch (dateFilter) {
          case "week":
            return updatedAt >= sevenDaysAgo;
          case "month":
            return updatedAt >= thirtyDaysAgo;
          case "today":
            return updatedAt.toDateString() === now.toDateString();
          default:
            return true;
        }
      });
    }

    setFilteredOpportunities(filtered);
  };

  const toggleSelectAll = () => {
    if (selectedOpportunities.size === filteredOpportunities.length) {
      setSelectedOpportunities(new Set());
    } else {
      setSelectedOpportunities(new Set(filteredOpportunities.map(opp => opp.id)));
    }
  };

  const toggleSelectOpportunity = (id: string) => {
    const newSelected = new Set(selectedOpportunities);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedOpportunities(newSelected);
  };

  const downloadOpportunities = (format: 'csv' | 'json' | 'pdf') => {
    const dataToDownload = selectedOpportunities.size > 0 
      ? filteredOpportunities.filter(opp => selectedOpportunities.has(opp.id))
      : filteredOpportunities;

    if (dataToDownload.length === 0) {
      alert("No opportunities to download.");
      return;
    }

    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `opportunities_${timestamp}`;

    if (format === 'csv') {
      downloadAsCSV(dataToDownload, filename);
    } else if (format === 'json') {
      downloadAsJSON(dataToDownload, filename);
    } else if (format === 'pdf') {
      downloadAsPDF(dataToDownload, filename);
    }
  };

  const downloadAsCSV = (data: Opportunity[], filename: string) => {
    const headers = [
      'ID', 'Title', 'Source', 'Source Record ID', 'Type', 'Status', 'Organization', 'Agency', 
      'Funder', 'Amount Min', 'Amount Max', 'Posted Date', 'Due Date', 'Location', 
      'NAICS Codes', 'States', 'Set Asides', 'Summary', 'Description', 'Created At', 'Updated At'
    ];

    const csvContent = [
      headers.join(','),
      ...data.map(opp => [
        opp.id,
        `"${opp.title.replace(/"/g, '""')}"`,
        opp.source,
        opp.source_record_id,
        opp.type,
        opp.status,
        `"${(opp.organization_name || '').replace(/"/g, '""')}"`,
        `"${(opp.agency || '').replace(/"/g, '""')}"`,
        `"${(opp.funder || '').replace(/"/g, '""')}"`,
        opp.amount_min || '',
        opp.amount_max || '',
        opp.posted_at || '',
        opp.due_at || '',
        `"${(opp.location || '').replace(/"/g, '""')}"`,
        `"${(opp.naics_codes || []).join(';')}"`,
        `"${(opp.states || []).join(';')}"`,
        `"${(opp.set_asides || []).join(';')}"`,
        `"${(opp.summary || '').replace(/"/g, '""')}"`,
        `"${(opp.description || '').replace(/"/g, '""')}"`,
        opp.created_at,
        opp.updated_at
      ].join(','))
    ].join('\n');

    downloadFile(csvContent, `${filename}.csv`, 'text/csv');
  };

  const downloadAsJSON = (data: Opportunity[], filename: string) => {
    const jsonContent = JSON.stringify(data, null, 2);
    downloadFile(jsonContent, `${filename}.json`, 'application/json');
  };

  const downloadAsPDF = (data: Opportunity[], filename: string) => {
    // Create HTML content for PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Opportunities Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; border-bottom: 2px solid #333; padding-bottom: 10px; }
          .opportunity { margin-bottom: 30px; padding: 15px; border: 1px solid #ddd; border-radius: 5px; }
          .title { font-size: 18px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
          .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
          .meta-item { font-size: 12px; }
          .meta-label { font-weight: bold; color: #666; }
          .description { margin-top: 10px; font-size: 14px; line-height: 1.4; }
          .page-break { page-break-after: always; }
        </style>
      </head>
      <body>
        <h1>Opportunities Report (${data.length} records)</h1>
        <p>Generated on: ${new Date().toLocaleString()}</p>
        ${data.map((opp, index) => `
          <div class="opportunity${index > 0 && index % 3 === 0 ? ' page-break' : ''}">
            <div class="title">${opp.title}</div>
            <div class="meta">
              <div class="meta-item"><span class="meta-label">Source:</span> ${opp.source}</div>
              <div class="meta-item"><span class="meta-label">Type:</span> ${opp.type.toUpperCase()}</div>
              <div class="meta-item"><span class="meta-label">Status:</span> ${opp.status}</div>
              <div class="meta-item"><span class="meta-label">Organization:</span> ${opp.organization_name || 'N/A'}</div>
              <div class="meta-item"><span class="meta-label">Agency:</span> ${opp.agency || 'N/A'}</div>
              <div class="meta-item"><span class="meta-label">Due Date:</span> ${opp.due_at ? new Date(opp.due_at).toLocaleDateString() : 'N/A'}</div>
            </div>
            ${opp.summary ? `<div class="description"><strong>Summary:</strong> ${opp.summary}</div>` : ''}
            ${opp.amount_min || opp.amount_max ? `<div class="meta-item"><span class="meta-label">Amount:</span> $${opp.amount_min?.toLocaleString() || '0'} - $${opp.amount_max?.toLocaleString() || 'N/A'}</div>` : ''}
          </div>
        `).join('')}
      </body>
      </html>
    `;

    // Create a new window and print
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 250);
    }
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const formatCurrency = (amount?: number) => {
    if (!amount) return "N/A";
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  useEffect(() => {
    loadOpportunities();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, statusFilter, typeFilter, dateFilter, opportunities]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">All Opportunities</h1>
            <p className="mt-1 text-sm text-gray-600">
              Complete listing of all opportunities ({filteredOpportunities.length} of {opportunities.length})
            </p>
            <p className="text-xs text-gray-500">
              Storage count: {getOpportunityCount()} opportunities in database
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              ← Back to Dashboard
            </Link>
            <Link href="/admin/opportunities" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Manage Opportunities
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 bg-white p-6 rounded-lg shadow border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <input
                type="text"
                placeholder="Search opportunities..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
                <option value="forecast">Forecast</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">All Types</option>
                <option value="rfp">RFP</option>
                <option value="grant">Grant</option>
                <option value="contract">Contract</option>
                <option value="ifa">IFA</option>
                <option value="rfi">RFI</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Modified</label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
              </select>
            </div>
          </div>

          {/* Download Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center gap-4">
              <button
                onClick={toggleSelectAll}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                {selectedOpportunities.size === filteredOpportunities.length ? 'Deselect All' : 'Select All'}
              </button>
              {selectedOpportunities.size > 0 && (
                <span className="text-sm text-gray-600">
                  {selectedOpportunities.size} selected
                </span>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 mr-2">Download:</span>
              <button
                onClick={() => downloadOpportunities('csv')}
                className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm font-medium"
              >
                CSV
              </button>
              <button
                onClick={() => downloadOpportunities('json')}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm font-medium"
              >
                JSON
              </button>
              <button
                onClick={() => downloadOpportunities('pdf')}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm font-medium"
              >
                PDF Report
              </button>
            </div>
          </div>
        </div>

        {/* Opportunities List */}
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-6 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading opportunities...</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center text-red-600">
              <p>Error loading opportunities: {error}</p>
              <button
                onClick={loadOpportunities}
                className="mt-2 text-blue-600 hover:text-blue-800 font-medium"
              >
                Try Again
              </button>
            </div>
          ) : filteredOpportunities.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <p>No opportunities found matching your filters.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedOpportunities.size === filteredOpportunities.length && filteredOpportunities.length > 0}
                        onChange={toggleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Opportunity Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Organization
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type & Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount Range
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dates
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredOpportunities.map((opp) => (
                    <tr key={opp.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedOpportunities.has(opp.id)}
                          onChange={() => toggleSelectOpportunity(opp.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {opp.title}
                          </div>
                          <div className="text-sm text-gray-500 truncate">
                            {opp.source} • {opp.source_record_id}
                          </div>
                          {opp.summary && (
                            <div className="text-xs text-gray-400 truncate mt-1">
                              {opp.summary.substring(0, 100)}...
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">
                          {opp.organization_name || opp.agency || "Unknown"}
                        </div>
                        {opp.funder && (
                          <div className="text-sm text-gray-500">
                            Funder: {opp.funder}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-900">{(opp.type || '').toUpperCase()}</div>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          opp.status === 'open' ? 'bg-green-100 text-green-800' :
                          opp.status === 'closed' ? 'bg-red-100 text-red-800' :
                          opp.status === 'forecast' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {opp.status || 'unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {opp.amount_min || opp.amount_max ? (
                          <div>
                            {opp.amount_min && <div>{formatCurrency(opp.amount_min)} min</div>}
                            {opp.amount_max && <div>{formatCurrency(opp.amount_max)} max</div>}
                          </div>
                        ) : (
                          <span className="text-gray-400">Not specified</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {opp.due_at ? (
                          <div>
                            <div className="font-medium">Due: {new Date(opp.due_at).toLocaleDateString()}</div>
                          </div>
                        ) : (
                          <span className="text-gray-400">No due date</span>
                        )}
                        <div className="text-xs text-gray-500 mt-1">
                          Updated: {new Date(opp.updated_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">
                        <Link
                          href={`/admin/opportunities/${opp.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}