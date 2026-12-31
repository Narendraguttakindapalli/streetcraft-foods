import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Code2,
  Mail,
  ExternalLink,
  Layers,
  ShieldCheck,
  Database,
  GraduationCap,
  Store,
  Users,
  Award,
  Hash,
} from 'lucide-react';

const TEAM_MEMBERS = [
  {
    name: 'G. Narendra',
    initials: 'GN',
    role: 'Team Leader',
    isLeader: true,
    enrollmentNo: '2403031460889',
    collegeEmail: '2403031460889@paruluniversity.ac.in',
    personalEmail: 'guttakindapallinarendra@gmail.com',
  },
  {
    name: 'P. Manideep',
    initials: 'PM',
    role: 'Team Member',
    isLeader: false,
    enrollmentNo: '2403031461226',
    collegeEmail: '2403031461226@paruluniversity.ac.in',
  },
  {
    name: 'K. Charantej Reddy',
    initials: 'KC',
    role: 'Team Member',
    isLeader: false,
    enrollmentNo: '2403031460469',
    collegeEmail: '2403031460469@paruluniversity.ac.in',
  },
  {
    name: 'K. Anunay',
    initials: 'KA',
    role: 'Team Member',
    isLeader: false,
    enrollmentNo: '2403031461389',
    collegeEmail: '2403031461389@paruluniversity.ac.in',
  },
  {
    name: 'M. Shiva Shankar',
    initials: 'MS',
    role: 'Team Member',
    isLeader: false,
    enrollmentNo: '2403031461268',
    collegeEmail: '2403031461268@paruluniversity.ac.in',
  },
];

const TECH_STACK = [
  { name: 'React 19 + Vite', role: 'Frontend UI & Kiosk' },
  { name: 'Tailwind CSS v4', role: 'Responsive Design' },
  { name: 'Node.js + Express v5', role: 'REST Backend API' },
  { name: 'MongoDB Atlas + Mongoose', role: 'Multi-Tenant Database' },
  { name: 'Socket.IO', role: 'Live Orders & Ready TV' },
  { name: 'Razorpay + UPI QR', role: 'Payments & Verification' },
  { name: 'Recharts + QRCode.react', role: 'P&L Graphs & QR Posters' },
  { name: 'JWT + bcryptjs + Resend', role: 'Auth & Owner OTP Email' },
];

const AboutDeveloperPage = ({ embedded = false }) => {
  const leader = TEAM_MEMBERS[0];
  const otherMembers = TEAM_MEMBERS.slice(1);

  const content = (
    <div className="max-w-5xl w-full mx-auto space-y-6">
      {!embedded && (
        <div className="flex items-center justify-between flex-wrap gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 hover:text-amber-400 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to OwnerDesk Login</span>
          </Link>

          <div className="inline-flex items-center gap-2 text-xs font-bold px-3.5 py-1.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Store className="w-3.5 h-3.5" />
            <span>OwnerDesk</span>
          </div>
        </div>
      )}

      {/* Project & University Header Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                <GraduationCap className="w-3.5 h-3.5" />
                Parul University
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <Users className="w-3.5 h-3.5" />
                5-Member Development Team
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              OwnerDesk — Project &amp; Team
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              Multi-owner shop &amp; street-stall management platform featuring
              touchscreen kiosk ordering, mobile QR menus, UPI payment
              verification, live kitchen queues, inventory tracking, and P&amp;L
              analytics.
            </p>
          </div>

          <a
            href="https://github.com/Narendraguttakindapalli/streetcraft-foods"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition shrink-0 self-start md:self-center"
          >
            <Code2 className="w-4 h-4" />
            <span>GitHub Source</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Team Leader Card */}
      <div
        className={`rounded-2xl p-6 border-2 shadow-sm ${
          embedded
            ? 'bg-amber-50/60 border-amber-300 text-slate-900'
            : 'bg-slate-900/95 border-amber-500/50 text-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-500 text-slate-950 font-black text-xl flex items-center justify-center shadow-md shrink-0">
            {leader.initials}
          </div>

          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold">{leader.name}</h2>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500 text-slate-950">
                <Award className="w-3 h-3" />
                {leader.role}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  embedded ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                <Hash className="w-3.5 h-3.5 text-amber-500" />
                Enrollment No: <strong>{leader.enrollmentNo}</strong>
              </span>

              <a
                href={`mailto:${leader.collegeEmail}`}
                className={`inline-flex items-center gap-1.5 hover:underline ${
                  embedded ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-amber-500" />
                <span>{leader.collegeEmail}</span>
              </a>

              <a
                href={`mailto:${leader.personalEmail}`}
                className={`inline-flex items-center gap-1.5 hover:underline ${
                  embedded ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-emerald-500" />
                <span>{leader.personalEmail}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Team Members Grid (Members 2 - 5) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {otherMembers.map((member, index) => (
          <div
            key={member.enrollmentNo}
            className={`rounded-2xl p-5 border flex items-start gap-4 ${
              embedded
                ? 'bg-white border-slate-200 text-slate-900 shadow-2xs'
                : 'bg-slate-900/90 border-slate-800 text-white'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 ${
                embedded
                  ? 'bg-slate-900 text-amber-400'
                  : 'bg-slate-800 text-amber-400 border border-slate-700'
              }`}
            >
              {member.initials}
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base">{member.name}</h3>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    embedded
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  Member #{index + 2}
                </span>
              </div>

              <p
                className={`text-xs flex items-center gap-1.5 ${
                  embedded ? 'text-slate-600' : 'text-slate-300'
                }`}
              >
                <Hash className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>
                  Enrollment No: <strong>{member.enrollmentNo}</strong>
                </span>
              </p>

              <a
                href={`mailto:${member.collegeEmail}`}
                className={`text-xs flex items-center gap-1.5 hover:underline break-all ${
                  embedded ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                <Mail className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{member.collegeEmail}</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {/* System Architecture Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div
          className={`rounded-2xl p-5 border ${
            embedded
              ? 'bg-white border-slate-200 text-slate-900'
              : 'bg-slate-900/90 border-slate-800 text-white'
          }`}
        >
          <Layers className="w-5 h-5 text-amber-500 mb-2" />
          <h3 className="font-bold text-sm">Multi-Owner Isolation</h3>
          <p
            className={`text-xs mt-1 leading-relaxed ${
              embedded ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            Each shop owner runs their own isolated branches, menus, workers,
            and receives UPI payments directly into their own bank account.
          </p>
        </div>

        <div
          className={`rounded-2xl p-5 border ${
            embedded
              ? 'bg-white border-slate-200 text-slate-900'
              : 'bg-slate-900/90 border-slate-800 text-white'
          }`}
        >
          <ShieldCheck className="w-5 h-5 text-emerald-500 mb-2" />
          <h3 className="font-bold text-sm">Zero-Trust Payments</h3>
          <p
            className={`text-xs mt-1 leading-relaxed ${
              embedded ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            Prices are computed strictly on the backend. Order tokens are
            generated atomically only after payment verification.
          </p>
        </div>

        <div
          className={`rounded-2xl p-5 border ${
            embedded
              ? 'bg-white border-slate-200 text-slate-900'
              : 'bg-slate-900/90 border-slate-800 text-white'
          }`}
        >
          <Database className="w-5 h-5 text-blue-500 mb-2" />
          <h3 className="font-bold text-sm">Real-Time Operations</h3>
          <p
            className={`text-xs mt-1 leading-relaxed ${
              embedded ? 'text-slate-600' : 'text-slate-400'
            }`}
          >
            Stall-isolated Socket.IO rooms sync live worker queues, pickup TV
            displays, inventory wastage, and P&amp;L reports.
          </p>
        </div>
      </div>

      {/* Technology Stack */}
      <div
        className={`rounded-2xl p-6 border ${
          embedded
            ? 'bg-white border-slate-200 text-slate-900'
            : 'bg-slate-900/90 border-slate-800 text-white'
        }`}
      >
        <h2 className="font-bold text-base mb-4">Technology Stack Used</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TECH_STACK.map((tech) => (
            <div
              key={tech.name}
              className={`p-3 rounded-xl border ${
                embedded
                  ? 'bg-slate-50 border-slate-200'
                  : 'bg-slate-950/80 border-slate-800'
              }`}
            >
              <p className="text-xs font-bold text-amber-500">{tech.name}</p>
              <p
                className={`text-[11px] mt-0.5 ${
                  embedded ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                {tech.role}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-5 sm:p-8 lg:p-12">
      {content}
    </div>
  );
};

export default AboutDeveloperPage;