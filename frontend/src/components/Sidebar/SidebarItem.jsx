import { NavLink } from "react-router-dom";

function SidebarItem({ link }) {
    const isExternal = link.path.startsWith("http");
    if (isExternal) {
        return (<a
            href={link.path}
            className="sb-item"
            target="_blank"
            rel="noopener noreferrer"
        >
            <link.icon className="sb-icon" />
            {link.label}
        </a>);
    }
    return (
        <NavLink to={link.path} className="sb-item">
            <link.icon className="sb-icon" />
            {link.label}
        </NavLink>
    );
}

export default SidebarItem;