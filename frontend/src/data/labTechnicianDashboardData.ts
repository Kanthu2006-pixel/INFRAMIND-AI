import type { LabTechnicianSnapshot } from '../types/labTechnicianDashboard'

export const LAB_TECHNICIAN_DEMO_SNAPSHOTS: readonly LabTechnicianSnapshot[] = [
  {
    snapshotLabel: 'Sample Shift A',
    assignedIssues: [
      {
        id: 'ISS-3012',
        computerId: 'HW108-PC-03',
        laboratory: 'Hardware & Embedded Lab 108',
        description: 'Ethernet link down and unable to acquire campus DHCP lease',
        priority: 'high',
        status: 'in-progress',
        reportedAt: '18 mins ago',
        diagnosticNote:
          'Demo note: Physical patch cable reseat logged; checking switch port VLAN profile.',
      },
      {
        id: 'ISS-3011',
        computerId: 'CS101-PC-14',
        laboratory: 'CS Lab 101 — Systems & Networks',
        description: 'Display driver reset occurring during Linux VM session',
        priority: 'medium',
        status: 'in-progress',
        reportedAt: '42 mins ago',
        diagnosticNote:
          'Demo note: Reviewing kernel display log and installed graphics package version.',
      },
      {
        id: 'ISS-3010',
        computerId: 'SE302-PC-21',
        laboratory: 'Software Engineering Lab 302',
        description: 'Boot partition flagged read-only after sudden power interruption',
        priority: 'high',
        status: 'pending',
        reportedAt: '1 hour ago',
        diagnosticNote:
          'Demo note: Queued for filesystem integrity inspection during scheduled lab window.',
      },
      {
        id: 'ISS-3009',
        computerId: 'AI204-PC-09',
        laboratory: 'AI & Data Science Lab 204',
        description: 'GPU workstation thermal fan curve running above baseline',
        priority: 'medium',
        status: 'pending',
        reportedAt: '2 hours ago',
        diagnosticNote:
          'Demo note: Awaiting physical chassis dust inspection and thermal sensor check.',
      },
      {
        id: 'ISS-3008',
        computerId: 'GC105-PC-18',
        laboratory: 'General Computing Lab 105',
        description: 'Front-panel USB ports intermittent on peripheral dock',
        priority: 'low',
        status: 'resolved',
        reportedAt: '3 hours ago',
        diagnosticNote:
          'Demo note: Sample case marked resolved after reseating internal front-panel header.',
      },
      {
        id: 'ISS-3007',
        computerId: 'CS101-PC-06',
        laboratory: 'CS Lab 101 — Systems & Networks',
        description: 'Campus printer spooler queue stalled on workstation profile',
        priority: 'low',
        status: 'resolved',
        reportedAt: 'Yesterday, 04:20 PM',
        diagnosticNote:
          'Demo note: Sample print spooler service restart documented and verified.',
      },
    ],
    groupedComputers: [
      {
        laboratory: 'Hardware & Embedded Lab 108',
        location: 'Engineering Block · Room 108',
        computers: [
          {
            computerId: 'HW108-PC-03',
            laboratory: 'Hardware & Embedded Lab 108',
            computerStatus: 'offline',
            issueStatus: 'In Progress (ISS-3012)',
          },
          {
            computerId: 'HW108-PC-08',
            laboratory: 'Hardware & Embedded Lab 108',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
          {
            computerId: 'HW108-PC-12',
            laboratory: 'Hardware & Embedded Lab 108',
            computerStatus: 'maintenance',
            issueStatus: 'Scheduled Check',
          },
        ],
      },
      {
        laboratory: 'CS Lab 101 — Systems & Networks',
        location: 'Academic Block A · Room 101',
        computers: [
          {
            computerId: 'CS101-PC-14',
            laboratory: 'CS Lab 101 — Systems & Networks',
            computerStatus: 'online',
            issueStatus: 'In Progress (ISS-3011)',
          },
          {
            computerId: 'CS101-PC-06',
            laboratory: 'CS Lab 101 — Systems & Networks',
            computerStatus: 'online',
            issueStatus: 'Resolved (ISS-3007)',
          },
          {
            computerId: 'CS101-PC-22',
            laboratory: 'CS Lab 101 — Systems & Networks',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
        ],
      },
      {
        laboratory: 'Software Engineering Lab 302',
        location: 'Academic Block B · Room 302',
        computers: [
          {
            computerId: 'SE302-PC-21',
            laboratory: 'Software Engineering Lab 302',
            computerStatus: 'offline',
            issueStatus: 'Pending (ISS-3010)',
          },
          {
            computerId: 'SE302-PC-04',
            laboratory: 'Software Engineering Lab 302',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
        ],
      },
    ],
    troubleshootingCases: [
      {
        id: 'TRB-104',
        computerId: 'HW108-PC-03',
        laboratory: 'Hardware & Embedded Lab 108',
        problemDescription: 'Ethernet link drops intermittently and DHCP requests time out.',
        diagnosticFindings:
          'Sample NIC counter shows link-flap events; local loopback check passed.',
        suggestedSolution:
          'Replace wall-jack patch cable and verify access switch port negotiation settings.',
        approvalStatus: 'approved',
        approvalLabel: 'Approved (Demo)',
        resolutionProgress: 'In Progress — hardware verification',
      },
      {
        id: 'TRB-103',
        computerId: 'SE302-PC-21',
        laboratory: 'Software Engineering Lab 302',
        problemDescription: 'Root filesystem mounted read-only following unexpected power loss.',
        diagnosticFindings:
          'Sample boot journal indicates unclean unmount flag on primary NVMe volume.',
        suggestedSolution:
          'Boot from maintenance image and run non-destructive filesystem check.',
        approvalStatus: 'pending-approval',
        approvalLabel: 'Pending Approval',
        resolutionProgress: 'Awaiting lab window sign-off',
      },
      {
        id: 'TRB-102',
        computerId: 'GC105-PC-18',
        laboratory: 'General Computing Lab 105',
        problemDescription: 'Front USB hub disconnects external keyboards during lab sessions.',
        diagnosticFindings:
          'Sample USB bus reset messages correlated with loose internal header connector.',
        suggestedSolution:
          'Power down workstation, reseat motherboard USB 3.0 header, and test ports.',
        approvalStatus: 'approved',
        approvalLabel: 'Approved (Demo)',
        resolutionProgress: 'Marked Resolved (Demo)',
      },
    ],
    recentActivity: [
      {
        id: 'TACT-505',
        category: 'issue-assigned',
        title: 'Issue assigned: ISS-3012 (HW108-PC-03)',
        detail: 'Network connectivity incident assigned for Lab Technician triage.',
        timestamp: '18 mins ago',
      },
      {
        id: 'TACT-504',
        category: 'investigation-started',
        title: 'Investigation started on CS101-PC-14',
        detail: 'Began reviewing sample display driver logs for ISS-3011.',
        timestamp: '35 mins ago',
      },
      {
        id: 'TACT-503',
        category: 'solution-suggested',
        title: 'Solution suggested for SE302-PC-21',
        detail: 'Documented maintenance-image filesystem check steps for ISS-3010.',
        timestamp: '52 mins ago',
      },
      {
        id: 'TACT-502',
        category: 'approval-received',
        title: 'Approval received for HW108-PC-03 check',
        detail: 'Super Admin approved scheduled switch-port diagnostic window.',
        timestamp: '1 hour ago',
      },
      {
        id: 'TACT-501',
        category: 'issue-resolved',
        title: 'Issue marked resolved: ISS-3008 (GC105-PC-18)',
        detail: 'Front-panel USB dock stability verified in sample maintenance log.',
        timestamp: '3 hours ago',
      },
    ],
  },
  {
    snapshotLabel: 'Sample Shift B',
    assignedIssues: [
      {
        id: 'ISS-3012',
        computerId: 'HW108-PC-03',
        laboratory: 'Hardware & Embedded Lab 108',
        description: 'Ethernet link down and unable to acquire campus DHCP lease',
        priority: 'high',
        status: 'in-progress',
        reportedAt: '18 mins ago',
        diagnosticNote:
          'Demo note: Replacement patch cable staged; confirming DHCP lease renewal.',
      },
      {
        id: 'ISS-3011',
        computerId: 'CS101-PC-14',
        laboratory: 'CS Lab 101 — Systems & Networks',
        description: 'Display driver reset occurring during Linux VM session',
        priority: 'medium',
        status: 'resolved',
        reportedAt: '42 mins ago',
        diagnosticNote:
          'Demo note: Sample graphics driver package updated and VM session test passed.',
      },
      {
        id: 'ISS-3010',
        computerId: 'SE302-PC-21',
        laboratory: 'Software Engineering Lab 302',
        description: 'Boot partition flagged read-only after sudden power interruption',
        priority: 'high',
        status: 'in-progress',
        reportedAt: '1 hour ago',
        diagnosticNote:
          'Demo note: Scheduled maintenance window approved; preparing bootable check.',
      },
      {
        id: 'ISS-3009',
        computerId: 'AI204-PC-09',
        laboratory: 'AI & Data Science Lab 204',
        description: 'GPU workstation thermal fan curve running above baseline',
        priority: 'medium',
        status: 'pending',
        reportedAt: '2 hours ago',
        diagnosticNote:
          'Demo note: Queued after Hardware Lab 108 network check completes.',
      },
      {
        id: 'ISS-3008',
        computerId: 'GC105-PC-18',
        laboratory: 'General Computing Lab 105',
        description: 'Front-panel USB ports intermittent on peripheral dock',
        priority: 'low',
        status: 'resolved',
        reportedAt: '3 hours ago',
        diagnosticNote:
          'Demo note: Sample case marked resolved after reseating internal front-panel header.',
      },
      {
        id: 'ISS-3007',
        computerId: 'CS101-PC-06',
        laboratory: 'CS Lab 101 — Systems & Networks',
        description: 'Campus printer spooler queue stalled on workstation profile',
        priority: 'low',
        status: 'resolved',
        reportedAt: 'Yesterday, 04:20 PM',
        diagnosticNote:
          'Demo note: Sample print spooler service restart documented and verified.',
      },
    ],
    groupedComputers: [
      {
        laboratory: 'Hardware & Embedded Lab 108',
        location: 'Engineering Block · Room 108',
        computers: [
          {
            computerId: 'HW108-PC-03',
            laboratory: 'Hardware & Embedded Lab 108',
            computerStatus: 'maintenance',
            issueStatus: 'In Progress (ISS-3012)',
          },
          {
            computerId: 'HW108-PC-08',
            laboratory: 'Hardware & Embedded Lab 108',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
          {
            computerId: 'HW108-PC-12',
            laboratory: 'Hardware & Embedded Lab 108',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
        ],
      },
      {
        laboratory: 'CS Lab 101 — Systems & Networks',
        location: 'Academic Block A · Room 101',
        computers: [
          {
            computerId: 'CS101-PC-14',
            laboratory: 'CS Lab 101 — Systems & Networks',
            computerStatus: 'online',
            issueStatus: 'Resolved (ISS-3011)',
          },
          {
            computerId: 'CS101-PC-06',
            laboratory: 'CS Lab 101 — Systems & Networks',
            computerStatus: 'online',
            issueStatus: 'Resolved (ISS-3007)',
          },
          {
            computerId: 'CS101-PC-22',
            laboratory: 'CS Lab 101 — Systems & Networks',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
        ],
      },
      {
        laboratory: 'Software Engineering Lab 302',
        location: 'Academic Block B · Room 302',
        computers: [
          {
            computerId: 'SE302-PC-21',
            laboratory: 'Software Engineering Lab 302',
            computerStatus: 'maintenance',
            issueStatus: 'In Progress (ISS-3010)',
          },
          {
            computerId: 'SE302-PC-04',
            laboratory: 'Software Engineering Lab 302',
            computerStatus: 'online',
            issueStatus: 'No Active Issue',
          },
        ],
      },
    ],
    troubleshootingCases: [
      {
        id: 'TRB-104',
        computerId: 'HW108-PC-03',
        laboratory: 'Hardware & Embedded Lab 108',
        problemDescription: 'Ethernet link drops intermittently and DHCP requests time out.',
        diagnosticFindings:
          'Sample NIC counter shows link-flap events; local loopback check passed.',
        suggestedSolution:
          'Replace wall-jack patch cable and verify access switch port negotiation settings.',
        approvalStatus: 'approved',
        approvalLabel: 'Approved (Demo)',
        resolutionProgress: 'Verifying patch cable replacement',
      },
      {
        id: 'TRB-103',
        computerId: 'SE302-PC-21',
        laboratory: 'Software Engineering Lab 302',
        problemDescription: 'Root filesystem mounted read-only following unexpected power loss.',
        diagnosticFindings:
          'Sample boot journal indicates unclean unmount flag on primary NVMe volume.',
        suggestedSolution:
          'Boot from maintenance image and run non-destructive filesystem check.',
        approvalStatus: 'approved',
        approvalLabel: 'Approved (Demo)',
        resolutionProgress: 'In Progress — maintenance window',
      },
      {
        id: 'TRB-102',
        computerId: 'CS101-PC-14',
        laboratory: 'CS Lab 101 — Systems & Networks',
        problemDescription: 'Display driver reset during hardware-accelerated Linux VM sessions.',
        diagnosticFindings:
          'Sample Xorg/Wayland log flagged mismatched Mesa driver dependency.',
        suggestedSolution:
          'Update workstation graphics package to campus-validated minor release.',
        approvalStatus: 'approved',
        approvalLabel: 'Approved (Demo)',
        resolutionProgress: 'Marked Resolved (Demo)',
      },
    ],
    recentActivity: [
      {
        id: 'TACT-506',
        category: 'issue-resolved',
        title: 'Issue marked resolved: ISS-3011 (CS101-PC-14)',
        detail: 'Sample display driver stability verified across VM test session.',
        timestamp: 'Just now (Demo)',
      },
      {
        id: 'TACT-505',
        category: 'approval-received',
        title: 'Approval received for SE302-PC-21',
        detail: 'Maintenance window cleared for non-destructive filesystem check.',
        timestamp: '12 mins ago',
      },
      {
        id: 'TACT-504',
        category: 'issue-assigned',
        title: 'Issue assigned: ISS-3012 (HW108-PC-03)',
        detail: 'Network connectivity incident assigned for Lab Technician triage.',
        timestamp: '18 mins ago',
      },
      {
        id: 'TACT-503',
        category: 'solution-suggested',
        title: 'Solution suggested for SE302-PC-21',
        detail: 'Documented maintenance-image filesystem check steps for ISS-3010.',
        timestamp: '52 mins ago',
      },
      {
        id: 'TACT-501',
        category: 'investigation-started',
        title: 'Investigation started on HW108-PC-03',
        detail: 'Inspecting sample switch port link state and cable continuity.',
        timestamp: '1 hour ago',
      },
    ],
  },
]
