import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosInstance, { getAssetUrl } from '../utils/axiosInstance';
import { useGoogleMapsLoader } from '../utils/useGoogleMaps';
import { 
  Users, User, Briefcase, Layout, 
  BookOpen, UserPlus, GraduationCap, Target,
  MapPin, AlertCircle, Eye, X} from 'lucide-react';
import { ProfileSkeleton, TableSkeleton } from '../components/Skeleton';
import { GoogleMap, Marker } from '@react-google-maps/api';

const tabs = [
  'Overview', 'Assigned Academics', 'Students', 'Teachers', 'Departments', 
  'Hostel', 'Library', 'Employees'
];

function CollegeDetails() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('Overview');
  const [college, setCollege] = useState(null);

  const { isLoaded } = useGoogleMapsLoader();
  
  // States for dynamic stats
  const [overviewData, setOverviewData] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalEmployees: 0,
    totalDepartments: 0,
    totalAlumni: 0,
    totalLeads: 0,
    activeStudents: 0,
    dropouts: 0
  });

  // State for active tab data
  const [tabData, setTabData] = useState([]);
  const [tabLoading, setTabLoading] = useState(false);

  // Modal State
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters for Students tab
  const [studentFilters, setStudentFilters] = useState({
    branch: 'All Branches',
    course: 'All Courses',
    year: 'All Years',
    session: 'All Sessions'
  });
  const [studentFilterOptions, setStudentFilterOptions] = useState({
    branches: [],
    courses: [],
    years: [],
    sessions: []
  });

  useEffect(() => {
    fetchCollegeDetails();
  }, [id]);

  useEffect(() => {
    if (activeTab !== 'Overview' && activeTab !== 'Assigned Academics') {
      fetchTabData(activeTab);
    }
  }, [activeTab, id]);

  const fetchCollegeDetails = async () => {
    setLoading(true);
    setError('');
    setActiveTab('Overview');
    try {
      const endpoints = ['students', 'teachers', 'employees', 'departments', 'leads', 'admissions'];
      const [collegeRes, ...results] = await Promise.allSettled([
        axiosInstance.get(`/colleges/${id}`),
        ...endpoints.map(ep => axiosInstance.get(`/colleges/${id}/details/${ep}`))
      ]);

      if (collegeRes.status !== 'fulfilled') {
        throw collegeRes.reason || new Error('College not found');
      }
      setCollege(collegeRes.value.data);

      const getList = (idx) => {
        const result = results[idx];
        if (result?.status === 'fulfilled' && Array.isArray(result.value?.data)) {
          return result.value.data;
        }
        return [];
      };

      const students = getList(0);
      const teachers = getList(1);
      const employees = getList(2);
      const departments = getList(3);
      const leads = getList(4);
      const admissions = getList(5);

      setOverviewData({
        totalStudents: students.length,
        totalTeachers: teachers.length,
        totalEmployees: employees.length,
        totalDepartments: departments.length,
        totalLeads: leads.length,
        totalAdmissions: admissions.length,
        totalAlumni: students.filter(s => s.status === 'Graduated').length,
        activeStudents: students.filter(s => s.status === 'Active').length,
        dropouts: students.filter(s => s.status === 'Dropped').length
      });
    } catch (err) {
      console.error(err);
      setError('College not found or error loading data');
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async (tab) => {
    setTabLoading(true);
    try {
      let params = {};
      
      if (tab === 'Students') {
        if (studentFilters.branch && studentFilters.branch !== 'All Branches') params.branch = studentFilters.branch;
        if (studentFilters.course && studentFilters.course !== 'All Courses') params.course = studentFilters.course;
        if (studentFilters.year && studentFilters.year !== 'All Years') params.year = studentFilters.year;
        if (studentFilters.session && studentFilters.session !== 'All Sessions') params.session = studentFilters.session;
      }

      const needsFilterOptions = tab === 'Students' && studentFilterOptions.branches.length === 0;
      const [res, filterRes] = await Promise.all([
        axiosInstance.get(`/colleges/${id}/details/${tab.toLowerCase()}`, { params }),
        needsFilterOptions ? axiosInstance.get(`/colleges/${id}/details/students/filters`) : Promise.resolve(null)
      ]);
      setTabData(res.data);

      if (filterRes) {
        setStudentFilterOptions({
          branches: filterRes.data.branches || [],
          courses: filterRes.data.courses || [],
          years: filterRes.data.years || [],
          sessions: filterRes.data.sessions || []
        });
      }
    } catch (err) {
      console.error(`Error fetching ${tab} data:`, err);
      setTabData([]);
    } finally {
      setTabLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'Students') {
      fetchTabData('Students');
    }
  }, [studentFilters]);

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (error || !college) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-red-500 gap-3">
        <AlertCircle size={40} />
        <p className="font-semibold">{error}</p>
        <Link to="/all-colleges" className="text-blue-500 hover:underline mt-2">Back to all colleges</Link>
      </div>
    );
  }

  const assignedAcademics = college.assignedAcademics || {
    courses: [],
    departments: [],
    semesters: [],
    sessions: [],
    subjects: [],
    designations: []
  };

  const overviewStats = [
    { title: 'Total Students', value: overviewData.totalStudents, icon: Users, color: 'text-blue-500', bg: 'bg-blue-50' },
    { title: 'Total Teachers', value: overviewData.totalTeachers, icon: User, color: 'text-orange-500', bg: 'bg-orange-50' },
    { title: 'Total Employees', value: overviewData.totalEmployees, icon: Briefcase, color: 'text-green-500', bg: 'bg-green-50' },
    { title: 'Total Courses', value: assignedAcademics.departments?.length ?? overviewData.totalDepartments, icon: Layout, color: 'text-purple-500', bg: 'bg-purple-50' },
    { title: 'Total Branches', value: assignedAcademics.courses?.length ?? 0, icon: BookOpen, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { title: 'Total Subjects', value: assignedAcademics.subjects?.length ?? 0, icon: Target, color: 'text-teal-500', bg: 'bg-teal-50' },
    { title: `Total Admissions (${new Date().getFullYear()})`, value: overviewData.totalAdmissions, icon: UserPlus, color: 'text-blue-500', bg: 'bg-blue-50' },
    { title: 'Total Alumni', value: overviewData.totalAlumni, icon: GraduationCap, color: 'text-amber-500', bg: 'bg-amber-50' }
  ];

  const quickStats = [
    { title: 'Active Students', value: overviewData.activeStudents, color: 'text-emerald-500' },
    { title: 'Passed Out Students', value: overviewData.totalAlumni, color: 'text-blue-500' },
    { title: 'Dropout Students', value: overviewData.dropouts, color: 'text-red-500' },
  ];

  const getColumns = () => {
    switch (activeTab) {
      case 'Students': return ['S.No', 'Student ID', 'Student Name', 'Course', 'Enrollment Date', 'Status', 'Action'];
      case 'Teachers': return ['S.No', 'Name', 'Department', 'Qualification', 'Experience'];
      case 'Departments': return ['S.No', 'Course / Department Name', 'Total Faculty', 'Source'];
      case 'Hostel': return ['S.No', 'Block Name', 'Capacity', 'Warden'];
      case 'Library': return ['S.No', 'Book Name', 'Author', 'Available Copies'];
      case 'Employees': return ['S.No', 'Name', 'Role', 'Department'];
      default: return [];
    }
  };

  const renderRow = (item, index) => {
    switch (activeTab) {
      case 'Students': return (
        <>
          <td className="py-3 px-5 text-[13px] text-gray-600">{index + 1}</td>
          <td className="py-3 px-5 text-[13px] font-semibold text-[#008744]">{item.studentId}</td>
          <td className="py-3 px-5 text-[13px] text-gray-800 font-medium">{item.studentName}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.course}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.enrollmentDate ? new Date(item.enrollmentDate).toLocaleDateString('en-GB') : 'N/A'}</td>
          <td className="py-3 px-5 text-[13px] font-semibold text-gray-800">{item.status}</td>
          <td className="py-3 px-5 text-[13px]">
            <button 
              onClick={() => setSelectedStudent(item)}
              className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
              title="View Full Profile"
            >
              <Eye size={16} />
            </button>
          </td>
        </>
      );
      case 'Teachers': return (
        <>
          <td className="py-3 px-5 text-[13px] text-gray-600">{index + 1}</td>
          <td className="py-3 px-5 text-[13px] font-semibold text-[#008744]">{item.name}</td>
          <td className="py-3 px-5 text-[13px] text-gray-800 font-medium">{item.department}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.qualification}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.experience}</td>
        </>
      );
      case 'Departments': {
        const matchedDept = assignedAcademics.departments?.find((d) => String(d._id) === String(item._id));
        const isMaster = Boolean(item.masterId || matchedDept?.isFromMaster);
        return (
          <>
            <td className="py-3 px-5 text-[13px] text-gray-600">{index + 1}</td>
            <td className="py-3 px-5 text-[13px] font-semibold text-[#008744]">{item.name}</td>
            <td className="py-3 px-5 text-[13px] text-gray-800 font-medium">{item.totalFaculty ?? 0}</td>
            <td className="py-3 px-5 text-[13px]">
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                isMaster ? 'bg-emerald-50 text-[#008744] border border-emerald-200' : 'bg-gray-100 text-gray-600'
              }`}>
                {isMaster ? 'Master Assigned' : 'College Custom'}
              </span>
            </td>
          </>
        );
      }
      case 'Hostel': return (
        <>
          <td className="py-3 px-5 text-[13px] text-gray-600">{index + 1}</td>
          <td className="py-3 px-5 text-[13px] font-semibold text-[#008744]">{item.blockName}</td>
          <td className="py-3 px-5 text-[13px] text-gray-800 font-medium">{item.capacity}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.warden}</td>
        </>
      );
      case 'Library': return (
        <>
          <td className="py-3 px-5 text-[13px] text-gray-600">{index + 1}</td>
          <td className="py-3 px-5 text-[13px] font-semibold text-[#008744]">{item.bookName}</td>
          <td className="py-3 px-5 text-[13px] text-gray-800 font-medium">{item.author}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.availableCopies}</td>
        </>
      );
      case 'Employees': return (
        <>
          <td className="py-3 px-5 text-[13px] text-gray-600">{index + 1}</td>
          <td className="py-3 px-5 text-[13px] font-semibold text-[#008744]">{item.name}</td>
          <td className="py-3 px-5 text-[13px] text-gray-800 font-medium">{item.role}</td>
          <td className="py-3 px-5 text-[13px] text-gray-600">{item.department}</td>
        </>
      );
      default: return null;
    }
  };

  const renderTable = () => {
    if (tabLoading) return <div className="p-4 bg-white rounded-xl shadow-sm border border-gray-100"><TableSkeleton rows={8} columns={6} /></div>;

    const columns = getColumns();

    let filtersUI = null;

    if (activeTab === 'Students') {
      filtersUI = (
        <div className="flex flex-wrap gap-3 mb-4 p-4 bg-gray-50/50 rounded-xl border border-gray-100">
          <select 
            value={studentFilters.branch} 
            onChange={(e) => setStudentFilters(p => ({ ...p, branch: e.target.value }))}
            className="flex-1 min-w-[150px] p-2 border border-gray-200 rounded-lg text-[13px] outline-none focus:border-[#008744]"
          >
            <option>All Branches</option>
            {studentFilterOptions.branches.map(b => <option key={b} value={b}>{b}</option>)}
          </select>

          <select 
            value={studentFilters.course} 
            onChange={(e) => setStudentFilters(p => ({ ...p, course: e.target.value }))}
            className="flex-1 min-w-[150px] p-2 border border-gray-200 rounded-lg text-[13px] outline-none focus:border-[#008744]"
          >
            <option>All Courses</option>
            {studentFilterOptions.courses.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select 
            value={studentFilters.year} 
            onChange={(e) => setStudentFilters(p => ({ ...p, year: e.target.value }))}
            className="flex-1 min-w-[150px] p-2 border border-gray-200 rounded-lg text-[13px] outline-none focus:border-[#008744]"
          >
            <option>All Years</option>
            {studentFilterOptions.years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>

          <select 
            value={studentFilters.session} 
            onChange={(e) => setStudentFilters(p => ({ ...p, session: e.target.value }))}
            className="flex-1 min-w-[150px] p-2 border border-gray-200 rounded-lg text-[13px] outline-none focus:border-[#008744]"
          >
            <option>All Sessions</option>
            {studentFilterOptions.sessions.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      );
    }



    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-[15px] font-bold text-gray-800 mb-6">{activeTab} Data</h3>
        {filtersUI}
        <div className="overflow-auto max-h-[500px]">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead className="sticky top-0 bg-gray-50 z-10 border-b border-gray-200">
              <tr>
                {columns.map((col, idx) => (
                  <th key={idx} className="py-3 px-5 text-[12px] font-bold text-gray-600">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tabData.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-16 text-center text-gray-500 font-medium">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <p>No data found for this category</p>
                    </div>
                  </td>
                </tr>
              ) : (
                tabData.map((item, index) => (
                  <tr key={item._id || index} className="border-b border-gray-50 hover:bg-gray-50/30 transition-colors">
                    {renderRow(item, index)}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-10">
      
      {/* Header & Breadcrumb */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-2">College Details</h1>
        <div className="flex items-center text-[12px] text-gray-500 font-medium">
          <Link to="/dashboard" className="hover:text-[#008744] transition-colors">Dashboard</Link>
          <span className="mx-2">&gt;</span>
          <Link to="/all-colleges" className="hover:text-[#008744] transition-colors">Colleges</Link>
          <span className="mx-2">&gt;</span>
          <span className="text-gray-800 font-semibold">{college.collegeName}</span>
        </div>
      </div>

      {/* Top Cards Profile & Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* College Profile */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gray-50 border border-gray-200 shrink-0 overflow-hidden p-2 flex items-center justify-center">
            {college.collegeLogo ? (
              <img src={getAssetUrl(college.collegeLogo)} alt="College Logo" className="w-full h-full object-cover rounded-full" />
            ) : (
              <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent((college.collegeName || 'C').charAt(0))}&background=random&color=fff&size=100`} alt="College Logo" className="w-full h-full object-cover rounded-full" />
            )}
          </div>
          
          <div className="flex-1 w-full">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
              <h2 className="text-[18px] sm:text-[20px] font-bold text-gray-800 leading-tight">{college.collegeName}</h2>
              <span className={`inline-flex items-center justify-center px-2.5 py-1 text-[11px] font-bold rounded-md w-fit ${
                college.isActive ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'
              }`}>
                {college.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-8">
              <div className="flex text-[13px]">
                <span className="text-gray-500 w-28 shrink-0">College Code :</span>
                <span className="font-semibold text-gray-800">{college.collegeCode}</span>
              </div>
              <div className="flex text-[13px]">
                <span className="text-gray-500 w-24 shrink-0">Contact :</span>
                <span className="font-semibold text-gray-800">{college.contactNumber || 'N/A'}</span>
              </div>
              <div className="flex text-[13px]">
                <span className="text-gray-500 w-28 shrink-0">AICTE Code :</span>
                <span className="font-semibold text-gray-800">{college.aicteCode || 'N/A'}</span>
              </div>
              <div className="flex text-[13px]">
                <span className="text-gray-500 w-24 shrink-0">Website :</span>
                {college.website ? (
                  <a href={college.website} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#008744] hover:underline break-all">
                    {college.website}
                  </a>
                ) : (
                  <span className="font-semibold text-gray-800">N/A</span>
                )}
              </div>
              <div className="flex text-[13px]">
                <span className="text-gray-500 w-28 shrink-0">Affiliation No :</span>
                <span className="font-semibold text-gray-800">{college.affiliationNumber || 'N/A'}</span>
              </div>
              <div className="flex text-[13px] sm:col-span-2">
                <span className="text-gray-500 w-28 shrink-0">Email :</span>
                <span className="font-semibold text-gray-800">{college.officialEmail || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Principal Info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col justify-center">
          <h3 className="text-[14px] font-bold text-gray-800 mb-5">Principal Information</h3>
          <div className="flex items-center gap-4 mb-5">
            <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-gray-200">
               <img src={`https://ui-avatars.com/api/?name=${college.principalName ? college.principalName.charAt(0) : 'P'}&background=random&color=fff`} alt="Principal" className="w-full h-full object-cover" />
            </div>
            <div>
              <h4 className="text-[15px] font-bold text-gray-800">{college.principalName || 'Not Assigned'}</h4>
              <p className="text-[12px] text-gray-500 font-medium">{college.principalQualification || 'Principal'}</p>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center text-[13px]">
              <span className="text-gray-500 w-16 shrink-0">Admin :</span>
              <span className="font-semibold text-gray-800">{college.adminMobile || 'N/A'}</span>
            </div>
            <div className="flex items-center text-[13px]">
              <span className="text-gray-500 w-16 shrink-0">Email :</span>
              <span className="font-semibold text-gray-800">{college.principalEmail || 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`whitespace-nowrap px-4 py-2 text-[13px] font-bold rounded-lg transition-colors ${
              activeTab === tab 
                ? 'bg-[#008744] text-white shadow-sm' 
                : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-800'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Overview Tab Content */}
      {activeTab === 'Overview' ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* College Overview Stats */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 className="text-[15px] font-bold text-gray-800 mb-6">College Overview</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {overviewStats.map((stat, index) => (
                  <div key={index} className="flex items-center gap-3 p-4 border border-gray-100 rounded-xl hover:border-gray-200 transition-colors">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${stat.bg} ${stat.color}`}>
                      <stat.icon size={18} strokeWidth={2} />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-gray-500 leading-tight mb-1">{stat.title}</p>
                      <p className="text-[16px] font-bold text-gray-800 leading-none">{stat.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Address Information */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-col">
              <h3 className="text-[15px] font-bold text-gray-800 mb-4">Address Information</h3>
              <div className="mb-4 text-[13px] text-gray-600 leading-relaxed font-medium">
                {college.address ? (
                  <>
                    {college.address},<br/>
                    {college.city}, {college.state}<br/>
                    {college.district} - {college.pinCode}
                  </>
                ) : 'No address provided'}
              </div>
              <div className="flex-1 w-full bg-gray-100 rounded-xl min-h-[200px] relative overflow-hidden flex items-center justify-center border border-gray-200">
                {isLoaded && college?.location?.lat != null && college?.location?.lng != null && college.location.lat !== '' && college.location.lng !== '' && !Number.isNaN(Number(college.location.lat)) && !Number.isNaN(Number(college.location.lng)) ? (
                  <GoogleMap
                    mapContainerStyle={{ width: '100%', height: '100%' }}
                    center={{ lat: Number(college.location.lat), lng: Number(college.location.lng) }}
                    zoom={16}
                    options={{
                      streetViewControl: false,
                      mapTypeControl: true,
                      mapTypeId: 'roadmap',
                      fullscreenControl: false,
                    }}
                  >
                    <Marker position={{ lat: Number(college.location.lat), lng: Number(college.location.lng) }} />
                  </GoogleMap>
                ) : (
                  <>
                    <div className="absolute inset-0 opacity-30" style={{
                      backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
                      backgroundSize: '20px 20px'
                    }}></div>
                    <div className="z-10 flex flex-col items-center gap-2 text-gray-400">
                      <MapPin size={32} className="text-red-500" />
                      <span className="text-[12px] font-bold">Location not set</span>
                    </div>
                  </>
                )}
              </div>
            </div>
            
          </div>

          {/* Assigned Master Academics Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-[15px] font-bold text-gray-800">Assigned Master Academics</h3>
                <p className="text-[12px] text-gray-500 mt-0.5">Academic & designation records currently active for this college</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('Assigned Academics')}
                  className="px-3.5 py-1.5 text-[12px] font-semibold text-[#008744] bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                >
                  View Assigned Data
                </button>
                <Link
                  to={`/edit-college/${id}`}
                  className="px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#008744] hover:bg-[#007338] rounded-lg transition-colors"
                >
                  Manage Assignments
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: 'Courses', items: assignedAcademics.departments },
                { label: 'Branches', items: assignedAcademics.courses },
                { label: 'Semesters', items: assignedAcademics.semesters },
                { label: 'Sessions', items: assignedAcademics.sessions },
                { label: 'Subjects', items: assignedAcademics.subjects },
                { label: 'Designations', items: assignedAcademics.designations },
              ].map((group) => {
                const list = group.items || [];
                const masterCount = list.filter((x) => x.isFromMaster).length;
                return (
                  <div key={group.label} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50">
                    <p className="text-[12px] font-semibold text-gray-500">{group.label}</p>
                    <p className="text-[22px] font-bold text-gray-800 mt-1 leading-none">{list.length}</p>
                    <p className="text-[11px] text-[#008744] font-medium mt-1.5">{masterCount} from Master Data</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Statistics */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-[15px] font-bold text-gray-800 mb-6">Quick Statistics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {quickStats.map((stat, index) => (
                <div key={index} className="border-r border-gray-100 last:border-0 pr-6">
                  <p className="text-[12px] font-bold text-gray-500 mb-2">{stat.title}</p>
                  <p className={`text-[28px] font-bold leading-none ${stat.color}`}>{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === 'Assigned Academics' ? (
        <div className="flex flex-col gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-[16px] font-bold text-gray-800">Assigned Academics &amp; Master Data</h3>
              <p className="text-[13px] text-gray-500 mt-0.5">
                All Courses, Branches, Semesters, Sessions, Subjects, and Designations linked to this college.
              </p>
            </div>
            <Link
              to={`/edit-college/${id}`}
              className="px-4 py-2 text-[13px] font-semibold text-white bg-[#008744] hover:bg-[#007338] rounded-lg transition-colors"
            >
              Edit / Assign Master Data
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[
              {
                key: 'departments',
                title: 'Courses (Departments)',
                emptyText: 'No courses assigned yet.',
                renderItem: (d) => (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-gray-800">{d.name}</span>
                    <span className="text-[11px] text-gray-500">Faculty: {d.totalFaculty ?? 0}</span>
                  </div>
                ),
              },
              {
                key: 'courses',
                title: 'Branches',
                emptyText: 'No branches assigned yet.',
                renderItem: (c) => (
                  <div>
                    <div className="text-[13px] font-semibold text-gray-800">{c.name}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      Code: {c.code} | Course: {c.department} | Duration: {c.duration} | Semesters: {c.totalSemesters}
                    </div>
                  </div>
                ),
              },
              {
                key: 'semesters',
                title: 'Semesters',
                emptyText: 'No semesters assigned yet.',
                renderItem: (s) => (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-gray-800">Semester {s.semesterNumber}</span>
                    <span className="text-[11px] text-gray-500">
                      Start: {s.startDate ? new Date(s.startDate).toLocaleDateString('en-GB') : 'N/A'}
                    </span>
                  </div>
                ),
              },
              {
                key: 'sessions',
                title: 'Sessions',
                emptyText: 'No sessions assigned yet.',
                renderItem: (ses) => (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-gray-800">{ses.name}</span>
                    <span className="text-[11px] text-gray-500">{ses.status || 'Active'}</span>
                  </div>
                ),
              },
              {
                key: 'subjects',
                title: 'Subjects',
                emptyText: 'No subjects assigned yet.',
                renderItem: (sub) => (
                  <div>
                    <div className="text-[13px] font-semibold text-gray-800">{sub.name}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      Code: {sub.code} | Sem {sub.semester} | {sub.department} - {sub.courseName} | Credits: {sub.credits ?? 0}
                    </div>
                  </div>
                ),
              },
            ].map((section) => {
              const items = assignedAcademics[section.key] || [];
              return (
                <div key={section.key} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
                  <div className="px-5 py-3.5 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between">
                    <h4 className="text-[14px] font-bold text-gray-800">{section.title}</h4>
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                      {items.length} assigned
                    </span>
                  </div>
                  <div className="p-4 flex flex-col gap-2.5 max-h-72 overflow-y-auto custom-scrollbar">
                    {items.length === 0 ? (
                      <p className="text-[12px] text-gray-400 italic text-center py-6">{section.emptyText}</p>
                    ) : (
                      items.map((item) => (
                        <div key={item._id} className="p-3 rounded-lg border border-gray-100 bg-gray-50/40 flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">{section.renderItem(item)}</div>
                          <span className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            item.isFromMaster
                              ? 'bg-emerald-100 text-[#008744]'
                              : 'bg-gray-200 text-gray-700'
                          }`}>
                            {item.isFromMaster ? 'Master Assigned' : 'Custom'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}

            {/* Designations full-width */}
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between">
                <h4 className="text-[14px] font-bold text-gray-800">Designations</h4>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-gray-600">
                  {(assignedAcademics.designations || []).length} assigned
                </span>
              </div>
              <div className="p-4 flex flex-wrap gap-2.5">
                {(assignedAcademics.designations || []).length === 0 ? (
                  <p className="text-[12px] text-gray-400 italic text-center py-6 w-full">No designations assigned yet.</p>
                ) : (
                  assignedAcademics.designations.map((des) => (
                    <div
                      key={des._id}
                      className={`px-3 py-2 rounded-lg border text-[12px] flex items-center gap-2 ${
                        des.isFromMaster ? 'bg-emerald-50/70 border-emerald-200 text-gray-800' : 'bg-gray-50 border-gray-200 text-gray-700'
                      }`}
                    >
                      <span className="font-semibold">{des.name}</span>
                      {des.level != null && <span className="text-[11px] text-gray-500">Lv.{des.level}</span>}
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                        des.isFromMaster ? 'bg-emerald-100 text-[#008744]' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {des.isFromMaster ? 'Master' : 'Custom'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        renderTable()
      )}

      {/* Student Details Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-8">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gradient-to-r from-[#008744] to-[#007338]">
              <h3 className="text-lg font-bold text-white">Student Details</h3>
              <button 
                onClick={() => setSelectedStudent(null)}
                className="text-white/80 hover:text-white transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
              {/* Basic Info Card */}
              <div className="bg-gradient-to-br from-[#008744]/5 to-[#008744]/10 rounded-xl p-6 mb-8">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-[#008744] flex items-center justify-center text-white text-2xl font-bold border-2 border-[#008744]/20 shadow-sm shrink-0">
                    {selectedStudent.studentName?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-gray-800">{selectedStudent.studentName}</h4>
                    <p className="text-sm text-[#008744] font-medium">{selectedStudent.course} {selectedStudent.branch ? `- ${selectedStudent.branch}` : ''}</p>
                  </div>
                  <div className="ml-auto">
                    <span className={`px-4 py-2 rounded-full text-xs font-bold tracking-wide inline-block ${
                      selectedStudent.status === 'Active' ? 'bg-emerald-100 text-emerald-700' :
                      selectedStudent.status === 'Graduated' ? 'bg-purple-100 text-purple-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {selectedStudent.status}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm mt-4 pt-4 border-t border-[#008744]/10">
                  <div>
                    <span className="text-gray-500 font-medium">Enrollment No:</span>
                    <span className="ml-2 font-bold text-gray-800">{selectedStudent.studentId}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 font-medium">Year:</span>
                    <span className="ml-2 font-bold text-gray-800">{selectedStudent.year || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 font-medium">Enrollment Date:</span>
                    <span className="ml-2 font-bold text-gray-800">{selectedStudent.enrollmentDate ? new Date(selectedStudent.enrollmentDate).toLocaleDateString('en-GB') : 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Personal Information */}
                <div className="space-y-4">
                  <h5 className="text-[13px] font-bold text-[#008744] uppercase tracking-wider border-b border-gray-200 pb-2">Personal Information</h5>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Email</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.email || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Mobile</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Date of Birth</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.dob ? new Date(selectedStudent.dob).toLocaleDateString('en-GB') : 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Gender</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.gender || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Category</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.category || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Religion</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.religion || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Aadhaar No</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.aadhaar || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Nationality</label>
                      <p className="text-[13px] font-medium text-gray-800">{selectedStudent.nationality || 'Indian'}</p>
                    </div>
                  </div>

                  {/* Addresses */}
                  <div className="pt-2">
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Current Address</label>
                    <p className="text-[13px] font-medium text-gray-800 leading-relaxed">{selectedStudent.address || 'Not Provided'}</p>
                  </div>
                  {selectedStudent.permanentAddress && (
                    <div className="pt-1">
                      <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Permanent Address</label>
                      <p className="text-[13px] font-medium text-gray-800 leading-relaxed">{`${selectedStudent.permanentAddress}, ${selectedStudent.permanentCity || ''}, ${selectedStudent.permanentPincode || ''}`}</p>
                    </div>
                  )}

                  {/* Portal Credentials */}
                  {(selectedStudent.username || selectedStudent.password) && (
                    <div className="pt-4 mt-4 border-t border-gray-100">
                      <h6 className="text-[11px] font-semibold text-[#008744] uppercase tracking-wider mb-3">Portal Credentials</h6>
                      <div className="flex gap-4">
                        <div className="flex-1 bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Username</label>
                          <p className="text-[13px] font-bold text-gray-800">{selectedStudent.username || 'Not Generated'}</p>
                        </div>
                        <div className="flex-1 bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide mb-1">Password</label>
                          <p className="text-[13px] font-bold text-gray-800">{selectedStudent.password || 'Not Generated'}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-8">
                  {/* Parent / Guardian Information */}
                  <div className="space-y-4">
                    <h5 className="text-[13px] font-bold text-[#008744] uppercase tracking-wider border-b border-gray-200 pb-2">Parent & Guardian Details</h5>
                    
                    <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Father's Name</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.fatherName || 'Not Provided'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Father's Mobile</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.fatherMobile || 'Not Provided'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Mother's Name</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.motherName || 'Not Provided'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Mother's Mobile</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.motherMobile || 'Not Provided'}</p>
                      </div>
                      {(selectedStudent.guardianName || selectedStudent.guardianMobile) && (
                        <>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Guardian Name</label>
                            <p className="text-[13px] font-medium text-gray-800">{selectedStudent.guardianName || 'Not Provided'}</p>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Guardian Mobile</label>
                            <p className="text-[13px] font-medium text-gray-800">{selectedStudent.guardianMobile || 'Not Provided'}</p>
                          </div>
                        </>
                      )}
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Parent Occupation</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.fatherOccupation || selectedStudent.motherOccupation || 'Not Provided'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Annual Income</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.annualIncome ? `₹${selectedStudent.annualIncome}` : 'Not Provided'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Academic Information */}
                  <div className="space-y-4">
                    <h5 className="text-[13px] font-bold text-[#008744] uppercase tracking-wider border-b border-gray-200 pb-2">Previous Education</h5>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">School / College</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.prevSchool || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Board / University</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.board || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Passing Year</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.passingYear || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Qualification</label>
                        <p className="text-[13px] font-medium text-gray-800">{selectedStudent.qualification || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wide mb-1">Percentage</label>
                        <p className="text-[13px] font-bold text-gray-800">{selectedStudent.percentage ? `${selectedStudent.percentage}%` : 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Documents Section */}
              <div className="mt-8">
                <h5 className="text-[13px] font-bold text-[#008744] uppercase tracking-wider border-b border-gray-200 pb-2 mb-4">Uploaded Documents</h5>
                {(!selectedStudent.documents || selectedStudent.documents.length === 0) ? (
                  <div className="text-center py-8 bg-gray-50 rounded-xl border border-gray-100 border-dashed">
                    <p className="text-gray-500 text-[13px] font-medium">No documents uploaded for this student.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {selectedStudent.documents.map((doc, idx) => (
                      <div key={idx} className="flex flex-col p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                            <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-[13px] font-bold text-gray-800 line-clamp-1" title={doc.name}>{doc.name}</p>
                            <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${doc.status === 'Verified' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                              {doc.status || 'Pending'}
                            </span>
                          </div>
                        </div>
                        {doc.url ? (
                          <a href={getAssetUrl(doc.url)} target="_blank" rel="noopener noreferrer" className="mt-auto block w-full text-center px-3 py-2 text-[12px] font-bold text-[#008744] bg-[#008744]/5 border border-[#008744]/20 rounded-lg hover:bg-[#008744] hover:text-white transition-all">
                            View Document
                          </a>
                        ) : (
                          <div className="mt-auto block w-full text-center px-3 py-2 text-[12px] font-bold text-gray-400 bg-gray-50 border border-gray-100 rounded-lg cursor-not-allowed">
                            Not Uploaded
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            
            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 flex justify-end bg-gray-50/50 rounded-b-2xl">
              <button 
                onClick={() => setSelectedStudent(null)}
                className="px-6 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-[13px] font-bold hover:bg-gray-50 transition-colors shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default CollegeDetails;
