import Navbar from "../../components/Navbar";

function Contact() {
  return (
    <div className="bg-gray-900 min-h-screen text-white">

      <Navbar />

      <div className="pt-24 px-6 max-w-xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">Contact Us</h1>

        <form className="flex flex-col gap-4">
          <input placeholder="Name" className="p-3 bg-gray-800 rounded" />
          <input placeholder="Email" className="p-3 bg-gray-800 rounded" />
          <textarea placeholder="Message" className="p-3 bg-gray-800 rounded" />

          <button className="bg-blue-600 py-2 rounded-xl">
            Send Enquiry
          </button>
        </form>
      </div>

    </div>
  );
}

export default Contact;
